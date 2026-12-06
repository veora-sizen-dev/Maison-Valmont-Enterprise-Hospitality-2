/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp, verifyBearerToken } from '../../../../shared/firebase/admin-auth';
import {
  firestoreBatchGetDocs,
  firestoreGetDoc,
  firestoreListCollection,
  firestoreQueryByField,
  getAdminRoleFromFirestore,
} from '../../../../shared/firebase/firestore-rest';
import { calculateOrderTotals } from '../../../../shared/api/payments/payments';
import type { MenuItem, Offer, Order, Room, RoomBooking } from '../../../../shared/api/contracts/schemas';
import {
  calculateStayExtrasCents,
  collectRedeemedVoucherCodes,
  validateGiftVoucherForCheckout,
  validatePromoOffer,
} from '../../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';
import { logError, logInfo } from '../../../../shared/lib/logger';

const FINANCE_READ_ROLES = new Set(['finance', 'branch_manager', 'hotel_manager', 'tenant_owner', 'super_admin']);

const PaymentIntentRequestSchema = z.object({
  domain: z.enum(['dining', 'hotel']),
  currency: z.enum(['USD', 'EUR', 'GBP', 'CHF', 'AED']).default('USD'),
  provider: z.enum(['stripe', 'paypal', 'apple_pay', 'google_pay', 'adyen_regional']).default('stripe'),
  promoCode: z.string().max(40).optional(),
  tipCents: z.number().int().min(0).max(500_000).default(0),
  splitWays: z.number().int().min(1).max(12).default(1),
  vatRatePercent: z.number().min(0).max(30).default(10),
  serviceChargePercent: z.number().min(0).max(25).default(0),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
        quantity: z.number().int().min(1).max(30),
        variantId: z.string().max(64).optional(),
        modifierIds: z.array(z.string().max(64)).max(20).optional(),
      })
    )
    .max(50)
    .optional(),
  roomId: z.string().max(128).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  ratePlanId: z.string().max(64).optional(),
  nights: z.number().int().min(1).max(60).optional(),
  extraIds: z.array(z.string().max(80)).max(20).optional(),
  extrasCount: z.number().int().min(0).max(20).optional(),
});

let cachedStripeKey: string | null = null;
let cachedStripeClient: Stripe | null = null;

function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  if (cachedStripeClient && cachedStripeKey === key) return cachedStripeClient;
  cachedStripeKey = key;
  cachedStripeClient = new Stripe(key);
  return cachedStripeClient;
}

export async function GET(req: NextRequest) {
  const startedAt = Date.now();
  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`pay-intent-get:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified) {
    return NextResponse.json({ error: 'Verified authentication required' }, { status: 401 });
  }

  const paymentIntentId = req.nextUrl.searchParams.get('payment_intent');
  if (!paymentIntentId || !/^pi_[a-zA-Z0-9_]+$/.test(paymentIntentId)) {
    return NextResponse.json({ error: 'Valid payment_intent query param required' }, { status: 400 });
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json(
      { error: 'Stripe gateway is not configured on the server.', code: 'STRIPE_NOT_CONFIGURED' },
      { status: 503 }
    );
  }
  try {
    const [intent, adminRole] = await Promise.all([
      stripe.paymentIntents.retrieve(paymentIntentId),
      getAdminRoleFromFirestore(identity.uid, identity.token),
    ]);
    const isFinanceStaff = Boolean(adminRole && FINANCE_READ_ROLES.has(adminRole));
    const isOwner = intent.metadata?.uid === identity.uid;
    if (!isFinanceStaff && !isOwner) {
      return NextResponse.json(
        { error: 'Insufficient permissions to inspect this payment intent' },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        intentId: intent.id,
        status: intent.status,
        amountCents: intent.amount,
        currency: intent.currency.toUpperCase(),
      },
      { headers: { 'Server-Timing': `payments_get;dur=${Date.now() - startedAt}` } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to retrieve payment intent' },
      { status: 502 }
    );
  }
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`pay-intent:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many payment requests. Please retry shortly.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = PaymentIntentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const identity = await verifyBearerToken(req);

  let authoritativeSubtotalCents = 0;
  let discountCents = 0;

  try {
    if (data.domain === 'dining') {
      if (!data.items || data.items.length === 0) {
        return NextResponse.json({ error: 'Order items are required for dining intent' }, { status: 400 });
      }
      const uniqueIds = Array.from(new Set(data.items.map((l) => l.menuItemId)));
      const dishes = await firestoreBatchGetDocs<MenuItem>(uniqueIds.map((id) => `menu_items/${id}`));
      const dishMap = new Map(dishes.filter(Boolean).map((d) => [d!.id, d!]));

      for (const line of data.items) {
        const dish = dishMap.get(line.menuItemId);
        if (!dish || dish.available === false) {
          return NextResponse.json(
            { error: `Menu item unavailable or not found in catalog: ${line.menuItemId}` },
            { status: 400 }
          );
        }
        const variantDelta = line.variantId
          ? dish.variants?.find((v) => v.id === line.variantId || v.label === line.variantId)?.priceDeltaCents ?? 0
          : 0;
        const modifiersTotal = (line.modifierIds ?? []).reduce((sum, modId) => {
          const mod = dish.modifiers?.find((m) => m.id === modId || m.name === modId);
          return sum + (mod?.priceCents ?? 0);
        }, 0);
        const unitCents = Math.max(0, dish.priceCents + variantDelta + modifiersTotal);
        authoritativeSubtotalCents += unitCents * line.quantity;
      }
    } else {
      if (!data.roomId) {
        return NextResponse.json({ error: 'Valid roomId is required for hotel booking intent' }, { status: 400 });
      }
      const room = await firestoreGetDoc<Room>(`rooms/${data.roomId}`);
      if (!room) {
        return NextResponse.json({ error: `Suite not found in catalog: ${data.roomId}` }, { status: 404 });
      }
      const plan = room.ratePlans?.find((rp) => rp.id === data.ratePlanId) ?? room.ratePlans?.[0];
      const nights = data.nights ?? 1;
      const extrasCents =
        data.extraIds && data.extraIds.length > 0
          ? calculateStayExtrasCents(data.extraIds)
          : (data.extrasCount ?? 0) * 6500;
      authoritativeSubtotalCents =
        Math.round(room.baseRateCents * (plan?.priceMultiplier ?? 1) * nights) + extrasCents;
    }

    if (data.promoCode) {
      const cleanCode = data.promoCode.trim().toUpperCase();
      if (cleanCode.startsWith('MV-GIFT-') && identity && identity.emailVerified) {
        const [vouchers, ownerOrders, ownerBookings] = await Promise.all([
          firestoreQueryByField<{
            id: string;
            code: string;
            amountCents: number;
            status: 'issued' | 'redeemed';
          }>('gift_vouchers', 'ownerUid', identity.uid, { idToken: identity.token }),
          firestoreQueryByField<Order>('orders', 'ownerUid', identity.uid, { idToken: identity.token }),
          firestoreQueryByField<RoomBooking>('room_bookings', 'ownerUid', identity.uid, {
            idToken: identity.token,
          }),
        ]);
        const matchedVoucher = vouchers.find((v) => v.code.toUpperCase() === cleanCode);
        const usedCodes = collectRedeemedVoucherCodes(ownerOrders, ownerBookings);
        const validation = validateGiftVoucherForCheckout(
          matchedVoucher,
          usedCodes,
          authoritativeSubtotalCents
        );
        discountCents = validation.valid ? validation.creditCents : 0;
      } else {
        const offers = await firestoreListCollection<Offer>('offers', { revalidateMs: 60_000 });
        const matchedOffer = offers.find((o) => o.code.toUpperCase() === cleanCode);
        const validation = validatePromoOffer(matchedOffer, authoritativeSubtotalCents);
        discountCents = validation.valid ? validation.discountCents : 0;
      }
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to verify authoritative catalog prices' },
      { status: 502 }
    );
  }

  const breakdown = calculateOrderTotals({
    subtotalCents: authoritativeSubtotalCents,
    discountCents,
    vatRatePercent: data.vatRatePercent,
    serviceChargePercent: data.serviceChargePercent,
    tipCents: data.tipCents,
    splitWays: data.splitWays,
  });

  if (breakdown.totalCents === 0) {
    if (discountCents > 0) {
      return NextResponse.json({
        intentId: null,
        clientSecret: null,
        skippedZeroTotal: true,
        mode: 'voucher-covered',
        status: 'covered_by_voucher',
        breakdown,
        currency: data.currency,
        verifiedUid: identity?.uid ?? null,
      });
    }
    return NextResponse.json(
      { error: 'Zero-amount checkout cannot generate a payment intent.' },
      { status: 400 }
    );
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json(
      {
        error:
          'Payment gateway is not configured (STRIPE_SECRET_KEY missing). Configure Stripe credentials on the server to process live payments.',
        code: 'STRIPE_NOT_CONFIGURED',
        breakdown,
        currency: data.currency,
      },
      { status: 503 }
    );
  }

  if (data.provider !== 'stripe') {
    return NextResponse.json(
      {
        error: `Provider '${data.provider}' is not enabled on this server instance. Select Stripe Card or configure the provider adapter.`,
        code: 'PROVIDER_NOT_CONFIGURED',
      },
      { status: 501 }
    );
  }

  const idempotencyKey = req.headers.get('idempotency-key')?.trim() || undefined;

  try {
    const intent = await stripe.paymentIntents.create(
      {
        amount: breakdown.totalCents,
        currency: data.currency.toLowerCase(),
        automatic_payment_methods: { enabled: true },
        capture_method: data.domain === 'hotel' ? 'manual' : 'automatic',
        metadata: {
          domain: data.domain,
          uid: identity?.uid || 'guest',
          ...(data.promoCode ? { promoCode: data.promoCode.trim().toUpperCase() } : {}),
        },
      },
      idempotencyKey ? { idempotencyKey } : undefined
    );

    logInfo('payments.intent_created', {
      requestId: req.headers.get('x-request-id') ?? undefined,
      intentId: intent.id,
      domain: data.domain,
      currency: data.currency,
      amountCents: breakdown.totalCents,
    });

    return NextResponse.json(
      {
        intentId: intent.id,
        clientSecret: intent.client_secret,
        mode: 'stripe-live',
        status: intent.status,
        breakdown,
        currency: data.currency,
        verifiedUid: identity?.uid ?? null,
      },
      { headers: { 'Server-Timing': `payments_post;dur=${Date.now() - startedAt}` } }
    );
  } catch (err) {
    logError('payments.intent_failed', {
      requestId: req.headers.get('x-request-id') ?? undefined,
      domain: data.domain,
      message: err instanceof Error ? err.message : 'Unknown error',
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Payment gateway communication failed' },
      { status: 502 }
    );
  }
}
