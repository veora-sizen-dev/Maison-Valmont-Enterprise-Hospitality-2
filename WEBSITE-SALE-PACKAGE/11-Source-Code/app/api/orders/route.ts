/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp, verifyBearerToken } from '../../../shared/firebase/admin-auth';
import {
  FIRESTORE_SERVER_TIMESTAMP,
  FirestoreRestError,
  firestoreCreateDoc,
  firestoreGetDoc,
  firestoreListCollection,
} from '../../../shared/firebase/firestore-rest';
import { OrderSchema, type MenuItem, type Offer, type Order } from '../../../shared/api/contracts/schemas';
import { calculateOrderTotals } from '../../../shared/api/payments/payments';
import { sanitizePlainText } from '../../../shared/api/security/security';
import { verifyTrustedOrigin } from '../../../shared/lib/request-security';
import { logError, logInfo } from '../../../shared/lib/logger';

const CreateOrderInputSchema = z.object({
  tenantId: z.string().min(1).max(64).default('valmont-group'),
  branchId: z.string().min(1).max(64),
  customerName: z.string().min(1).max(120),
  customerEmail: z.string().email().max(180).optional(),
  channel: z.enum(['delivery', 'pickup', 'dine_in', 'room_service']),
  deliveryZone: z.string().max(80).optional(),
  tableOrRoomNumber: z.string().max(40).optional(),
  scheduledFor: z.string().max(64).optional(),
  promoCode: z.string().max(40).optional(),
  tipCents: z.number().int().min(0).max(500_000).default(0),
  paymentMethod: z.string().min(1).max(32).default('stripe'),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
        quantity: z.number().int().min(1).max(30),
        variantLabel: z.string().max(64).optional(),
        modifiers: z.array(z.string().max(64)).max(20).optional(),
        specialInstructions: z.string().max(300).optional(),
      })
    )
    .min(1)
    .max(50),
});

export async function GET(req: NextRequest) {
  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified) {
    return NextResponse.json({ error: 'Verified authentication required' }, { status: 401 });
  }

  try {
    const orders = await firestoreListCollection<Order>('orders', { idToken: identity.token });
    return NextResponse.json({ items: orders, total: orders.length });
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to fetch orders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`orders:${ip}`, 30, 60_000);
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = CreateOrderInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid order payload', issues: parsed.error.issues }, { status: 400 });
  }

  const idempotencyKey = req.headers.get('idempotency-key')?.trim() || undefined;

  try {
    const uniqueIds = Array.from(new Set(parsed.data.items.map((l) => l.menuItemId)));
    const catalogItems = await Promise.all(uniqueIds.map((id) => firestoreGetDoc<MenuItem>(`menu_items/${id}`)));
    const catalogMap = new Map(catalogItems.filter(Boolean).map((item) => [item!.id, item!]));

    const authoritativeItems = [];
    let subtotalCents = 0;

    for (const line of parsed.data.items) {
      const dish = catalogMap.get(line.menuItemId);
      if (!dish || dish.available === false) {
        return NextResponse.json(
          { error: `Menu item unavailable: ${line.menuItemId}` },
          { status: 400 }
        );
      }
      const variantDelta = line.variantLabel
        ? dish.variants?.find((v) => v.label === line.variantLabel || v.id === line.variantLabel)?.priceDeltaCents ?? 0
        : 0;
      const modifiersTotal = (line.modifiers ?? []).reduce((sum, modName) => {
        const mod = dish.modifiers?.find((m) => m.name === modName || m.id === modName);
        return sum + (mod?.priceCents ?? 0);
      }, 0);
      const unitPriceCents = Math.max(0, dish.priceCents + variantDelta + modifiersTotal);
      subtotalCents += unitPriceCents * line.quantity;
      authoritativeItems.push({
        menuItemId: dish.id,
        name: dish.name,
        quantity: line.quantity,
        unitPriceCents,
        ...(line.variantLabel ? { variantLabel: sanitizePlainText(line.variantLabel) } : {}),
        modifiers: (line.modifiers ?? []).map((m) => sanitizePlainText(m)),
        ...(line.specialInstructions
          ? { specialInstructions: sanitizePlainText(line.specialInstructions) }
          : {}),
      });
    }

    let discountCents = 0;
    if (parsed.data.promoCode) {
      const offers = await firestoreListCollection<Offer>('offers');
      const code = parsed.data.promoCode.trim().toUpperCase();
      const matched = offers.find((o) => o.active && o.code.toUpperCase() === code);
      if (matched && subtotalCents >= (matched.minSpendCents ?? 0)) {
        discountCents =
          matched.discountType === 'percent'
            ? Math.round((subtotalCents * matched.discountValue) / 100)
            : matched.discountValue;
      }
    }

    const breakdown = calculateOrderTotals({
      subtotalCents,
      discountCents,
      vatRatePercent: 10,
      serviceChargePercent: 0,
      tipCents: parsed.data.tipCents,
      splitWays: 1,
    });

    const id = `ORD-${Date.now()}`;
    const now = new Date();
    const record: Record<string, unknown> = {
      id,
      ownerUid: identity.uid,
      tenantId: parsed.data.tenantId,
      branchId: parsed.data.branchId,
      customerName: sanitizePlainText(parsed.data.customerName),
      ...(parsed.data.customerEmail || identity.email
        ? { customerEmail: (parsed.data.customerEmail || identity.email).trim() }
        : {}),
      channel: parsed.data.channel,
      status: 'received',
      ...(parsed.data.deliveryZone ? { deliveryZone: sanitizePlainText(parsed.data.deliveryZone) } : {}),
      ...(parsed.data.tableOrRoomNumber
        ? { tableOrRoomNumber: sanitizePlainText(parsed.data.tableOrRoomNumber) }
        : {}),
      ...(parsed.data.scheduledFor ? { scheduledFor: sanitizePlainText(parsed.data.scheduledFor) } : {}),
      ...(parsed.data.promoCode ? { promoCode: parsed.data.promoCode.trim().toUpperCase() } : {}),
      items: authoritativeItems,
      subtotalCents: breakdown.subtotalCents,
      discountCents: breakdown.discountCents,
      taxCents: breakdown.vatCents,
      tipCents: parsed.data.tipCents,
      totalCents: breakdown.totalCents,
      currency: 'USD',
      paymentMethod: parsed.data.paymentMethod,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      createdAt: FIRESTORE_SERVER_TIMESTAMP,
    };

    const validated = OrderSchema.safeParse({ ...record, createdAt: now.toISOString() });
    if (!validated.success) {
      return NextResponse.json({ error: 'Order schema validation failed', issues: validated.error.issues }, { status: 400 });
    }

    const created = await firestoreCreateDoc<Order>('orders', id, record, identity.token);
    logInfo('orders.created', {
      requestId: req.headers.get('x-request-id') ?? undefined,
      orderId: id,
      channel: parsed.data.channel,
      branchId: parsed.data.branchId,
      totalCents: breakdown.totalCents,
    });
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    logError('orders.create_failed', {
      requestId: req.headers.get('x-request-id') ?? undefined,
      message: err instanceof Error ? err.message : 'Unknown error',
    });
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to submit order' }, { status: 500 });
  }
}
