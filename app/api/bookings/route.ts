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
  firestoreBatchGetDocs,
  firestoreCommitWrites,
  firestoreListCollection,
  firestoreQueryByField,
  getAdminRoleFromFirestore,
  type CommitWriteOp,
} from '../../../shared/firebase/firestore-rest';
import type { Offer, Order, Room, RoomBooking, TenantSettings } from '../../../shared/api/contracts/schemas';
import { sanitizePlainText } from '../../../shared/api/security/security';
import {
  calculateStayExtrasCents,
  calculateStayQuoteTotals,
  collectRedeemedVoucherCodes,
  enumerateStayNights,
  generateRecordId,
  validateGiftVoucherForCheckout,
  validatePromoOffer,
} from '../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../shared/lib/request-security';

const HOTEL_READ_ROLES = new Set([
  'receptionist',
  'housekeeping',
  'concierge',
  'hotel_manager',
  'branch_manager',
  'finance',
  'tenant_owner',
  'super_admin',
]);

const CreateBookingSchema = z.object({
  tenantId: z.string().min(1).max(64).default('valmont-group'),
  branchId: z.string().min(1).max(64),
  roomId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  guestName: z.string().min(1).max(120),
  guestEmail: z.string().email().max(180),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guestsCount: z.number().int().min(1).max(12),
  ratePlanId: z.string().min(1).max(64),
  extras: z.array(z.string().max(80)).max(20).default([]),
  specialRequests: z.string().max(600).optional(),
  promoCode: z.string().max(40).optional(),
  earlyCheckIn: z.boolean().default(false),
  lateCheckOut: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  const startedAt = Date.now();
  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified) {
    return NextResponse.json({ error: 'Verified authentication required' }, { status: 401 });
  }

  try {
    const adminRole = await getAdminRoleFromFirestore(identity.uid, identity.token);
    const isStaff = Boolean(adminRole && HOTEL_READ_ROLES.has(adminRole));
    const items = isStaff
      ? await firestoreListCollection<RoomBooking>('room_bookings', { idToken: identity.token })
      : await firestoreQueryByField<RoomBooking>('room_bookings', 'ownerUid', identity.uid, {
          idToken: identity.token,
        });
    return NextResponse.json(
      { items, total: items.length },
      { headers: { 'Server-Timing': `bookings_get;dur=${Date.now() - startedAt}` } }
    );
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to fetch room bookings' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`bookings:${ip}`, 25, 60_000);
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

  const parsed = CreateBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid booking fields', issues: parsed.error.issues }, { status: 400 });
  }

  const nights = enumerateStayNights(parsed.data.checkIn, parsed.data.checkOut);
  if (nights.length === 0) {
    return NextResponse.json({ error: 'checkOut must be after checkIn (max 60 nights)' }, { status: 400 });
  }

  try {
    const slotPaths = nights.map(
      (nightDate) => `availability_slots/${parsed.data.roomId}_${nightDate.replaceAll('-', '')}`
    );
    const batchDocs = await firestoreBatchGetDocs<Record<string, unknown>>([
      `rooms/${parsed.data.roomId}`,
      `settings/${parsed.data.tenantId}`,
      ...slotPaths,
    ]);
    const room = batchDocs[0] as (Room & { id: string }) | null;
    const settings = batchDocs[1] as (TenantSettings & { id: string }) | null;
    const existingSlots = batchDocs.slice(2) as Array<({ id: string; status?: string }) | null>;

    if (!room) {
      return NextResponse.json({ error: `Suite not found: ${parsed.data.roomId}` }, { status: 404 });
    }
    if (parsed.data.guestsCount > room.maxGuests) {
      return NextResponse.json(
        { error: `Suite capacity exceeded (max ${room.maxGuests} guests)` },
        { status: 400 }
      );
    }

    const conflictingSlot = existingSlots.find((s) => s && s.status === 'held');
    if (conflictingSlot) {
      return NextResponse.json(
        { error: 'Selected suite dates are no longer available. Please choose different dates or another suite.' },
        { status: 409 }
      );
    }

    const plan = room.ratePlans?.find((rp) => rp.id === parsed.data.ratePlanId) ?? room.ratePlans?.[0];
    const nightlyCents = Math.round(room.baseRateCents * (plan?.priceMultiplier ?? 1));
    const roomSubtotalCents = nightlyCents * nights.length;
    const extrasCents = calculateStayExtrasCents(parsed.data.extras);
    const rawSubtotalCents = roomSubtotalCents + extrasCents;
    const taxRatePercent = settings?.taxRatePercent ?? 10;

    let appliedPromoCode = '';
    let discountCents = 0;

    if (parsed.data.promoCode && parsed.data.promoCode.trim()) {
      const cleanCode = parsed.data.promoCode.trim().toUpperCase();
      if (cleanCode.startsWith('MV-GIFT-')) {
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
        const voucherValidation = validateGiftVoucherForCheckout(matchedVoucher, usedCodes, rawSubtotalCents);
        if (!voucherValidation.valid) {
          const status =
            voucherValidation.reason === 'ALREADY_REDEEMED'
              ? 409
              : voucherValidation.reason === 'NOT_FOUND'
                ? 404
                : 400;
          return NextResponse.json(
            {
              error:
                voucherValidation.reason === 'ALREADY_REDEEMED'
                  ? `Voucher ${cleanCode} has already been redeemed.`
                  : voucherValidation.reason === 'NOT_FOUND'
                    ? `Gift voucher ${cleanCode} was not found under your verified account.`
                    : `Voucher ${cleanCode} has no remaining balance.`,
            },
            { status }
          );
        }
        appliedPromoCode = cleanCode;
        discountCents = voucherValidation.creditCents;
      } else {
        const offers = await firestoreListCollection<Offer>('offers', { revalidateMs: 60_000 });
        const matchedOffer = offers.find((o) => o.code.toUpperCase() === cleanCode);
        const offerValidation = validatePromoOffer(matchedOffer, rawSubtotalCents);
        if (!offerValidation.valid) {
          return NextResponse.json(
            { error: `Promo code ${cleanCode} is not eligible (${offerValidation.reason?.toLowerCase() ?? 'invalid'}).` },
            { status: 400 }
          );
        }
        appliedPromoCode = cleanCode;
        discountCents = offerValidation.discountCents;
      }
    }

    const stayTotals = calculateStayQuoteTotals({
      roomSubtotalCents,
      extrasCents,
      discountCents,
      vatRatePercent: taxRatePercent,
    });
    const subtotalCents = stayTotals.subtotalCents;
    const taxesCents = stayTotals.taxesCents;
    const totalCents = stayTotals.totalCents;

    const id = generateRecordId('BKG');
    const branchCode = parsed.data.branchId.slice(0, 3).toUpperCase();
    const confirmationCode = `MV-${branchCode}-${id.slice(-6)}`;

    const slotOps: CommitWriteOp[] = nights.map((nightDate, idx) => {
      const slotId = `${room.id}_${nightDate.replaceAll('-', '')}`;
      const existingSlot = existingSlots[idx];
      if (existingSlot) {
        return {
          type: 'update',
          path: `availability_slots/${slotId}`,
          existsPrecondition: true,
          updateMask: ['ownerUid', 'status'],
          data: {
            ownerUid: identity.uid,
            status: 'held',
            updatedAt: FIRESTORE_SERVER_TIMESTAMP,
          },
        };
      }
      return {
        type: 'create',
        path: `availability_slots/${slotId}`,
        existsPrecondition: false,
        data: {
          id: slotId,
          ownerUid: identity.uid,
          tenantId: parsed.data.tenantId,
          branchId: parsed.data.branchId,
          resourceType: 'room',
          resourceId: room.id,
          startDate: nightDate,
          endDate: nightDate,
          status: 'held',
          updatedAt: FIRESTORE_SERVER_TIMESTAMP,
        },
      };
    });

    const cleanExtras = parsed.data.extras.map((e) => sanitizePlainText(e));
    const bookingOp: CommitWriteOp = {
      type: 'create',
      path: `room_bookings/${id}`,
      existsPrecondition: false,
      data: {
        id,
        ownerUid: identity.uid,
        tenantId: parsed.data.tenantId,
        branchId: parsed.data.branchId,
        roomId: room.id,
        roomName: room.name,
        guestName: sanitizePlainText(parsed.data.guestName),
        guestEmail: parsed.data.guestEmail.trim(),
        checkIn: parsed.data.checkIn,
        checkOut: parsed.data.checkOut,
        guestsCount: parsed.data.guestsCount,
        ratePlanId: plan?.id || parsed.data.ratePlanId,
        extras: cleanExtras,
        ...(parsed.data.specialRequests
          ? { specialRequests: sanitizePlainText(parsed.data.specialRequests) }
          : {}),
        earlyCheckIn: parsed.data.earlyCheckIn,
        lateCheckOut: parsed.data.lateCheckOut,
        subtotalCents,
        taxesCents,
        totalCents,
        status: 'confirmed',
        confirmationCode,
        folio: [
          {
            id: generateRecordId('FOL'),
            description: `${nights.length} Night(s) — ${room.name}`,
            amountCents: roomSubtotalCents,
            date: parsed.data.checkIn,
            category: 'room',
          },
          ...(extrasCents > 0
            ? [
                {
                  id: generateRecordId('EXT'),
                  description: `Stay Extras (${cleanExtras.join(', ')})`,
                  amountCents: extrasCents,
                  date: parsed.data.checkIn,
                  category: 'spa',
                },
              ]
            : []),
          ...(stayTotals.discountCents > 0 && appliedPromoCode
            ? [
                {
                  id: `FOL-PROMO-${appliedPromoCode.replace(/[^A-Z0-9_-]/g, '')}`,
                  description: appliedPromoCode.startsWith('MV-GIFT-')
                    ? `Gift Voucher Redemption (${appliedPromoCode})`
                    : `Privilege Credit (${appliedPromoCode})`,
                  amountCents: -stayTotals.discountCents,
                  date: parsed.data.checkIn,
                  category: 'payment',
                },
              ]
            : []),
          {
            id: generateRecordId('TAX'),
            description: `City & Hospitality VAT (${taxRatePercent}%)`,
            amountCents: taxesCents,
            date: parsed.data.checkIn,
            category: 'tax',
          },
        ],
        createdAt: FIRESTORE_SERVER_TIMESTAMP,
      },
    };

    const commitTime = await firestoreCommitWrites([...slotOps, bookingOp], identity.token);

    return NextResponse.json(
      {
        item: {
          ...bookingOp.data,
          id,
          createdAt: commitTime || new Date().toISOString(),
        },
      },
      {
        status: 201,
        headers: { 'Server-Timing': `bookings_post;dur=${Date.now() - startedAt}` },
      }
    );
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      const isConflict = err.status === 409 || err.code === 'ALREADY_EXISTS' || err.code === 'FAILED_PRECONDITION';
      return NextResponse.json(
        {
          error: isConflict
            ? 'Selected suite dates are no longer available. Please choose different dates or another suite.'
            : err.message,
          code: err.code,
        },
        { status: isConflict ? 409 : err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to create booking' }, { status: 500 });
  }
}
