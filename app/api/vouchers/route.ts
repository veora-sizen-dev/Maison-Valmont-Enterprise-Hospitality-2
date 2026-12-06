/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { checkServerRateLimit, getClientIp, verifyBearerToken } from '../../../shared/firebase/admin-auth';
import {
  FirestoreRestError,
  firestoreListCollection,
  firestoreQueryByField,
  getAdminRoleFromFirestore,
} from '../../../shared/firebase/firestore-rest';
import type { Order, RoomBooking } from '../../../shared/api/contracts/schemas';
import {
  collectRedeemedVoucherCodes,
  validateGiftVoucherForCheckout,
} from '../../../shared/lib/hospitality-math';

interface StoredVoucher {
  id: string;
  ownerUid: string;
  code: string;
  amountCents: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'CHF' | 'AED';
  recipientName: string;
  message?: string;
  style: 'emerald' | 'obsidian' | 'travertine';
  status: 'issued' | 'redeemed';
  createdAt: string;
}

const VOUCHER_ADMIN_ROLES = new Set(['finance', 'marketing', 'tenant_owner', 'super_admin']);

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`vouchers:${ip}`, 40, 60_000);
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

  const requestedCode = req.nextUrl.searchParams.get('code')?.trim().toUpperCase();

  try {
    const adminRole = await getAdminRoleFromFirestore(identity.uid, identity.token);
    const isVoucherStaff = Boolean(adminRole && VOUCHER_ADMIN_ROLES.has(adminRole));

    const [vouchers, scopedOrders, scopedBookings] = await Promise.all([
      isVoucherStaff
        ? firestoreListCollection<StoredVoucher>('gift_vouchers', { idToken: identity.token })
        : firestoreQueryByField<StoredVoucher>('gift_vouchers', 'ownerUid', identity.uid, {
            idToken: identity.token,
          }),
      isVoucherStaff
        ? firestoreListCollection<Order>('orders', { idToken: identity.token })
        : firestoreQueryByField<Order>('orders', 'ownerUid', identity.uid, {
            idToken: identity.token,
          }),
      isVoucherStaff
        ? firestoreListCollection<RoomBooking>('room_bookings', { idToken: identity.token })
        : firestoreQueryByField<RoomBooking>('room_bookings', 'ownerUid', identity.uid, {
            idToken: identity.token,
          }),
    ]);

    const usedCodes = collectRedeemedVoucherCodes(scopedOrders, scopedBookings);

    const enriched = vouchers.map((v) => {
      const check = validateGiftVoucherForCheckout(v, usedCodes, v.amountCents);
      return {
        id: v.id,
        code: v.code,
        amountCents: v.amountCents,
        currency: v.currency,
        recipientName: v.recipientName,
        style: v.style,
        status: check.valid ? 'issued' : 'redeemed',
        redeemable: check.valid,
        createdAt: v.createdAt,
      };
    });

    if (requestedCode) {
      const match = enriched.find((v) => v.code.toUpperCase() === requestedCode);
      if (!match) {
        return NextResponse.json(
          { error: `Voucher ${requestedCode} was not found under your verified account.` },
          { status: 404 }
        );
      }
      return NextResponse.json({ voucher: match });
    }

    return NextResponse.json({ items: enriched, total: enriched.length });
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to verify gift vouchers' }, { status: 500 });
  }
}
