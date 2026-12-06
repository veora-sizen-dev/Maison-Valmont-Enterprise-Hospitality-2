/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp, verifyBearerToken } from '../../../../shared/firebase/admin-auth';
import {
  FIRESTORE_SERVER_TIMESTAMP,
  FirestoreRestError,
  firestoreBatchGetDocs,
  firestoreCommitWrites,
  firestoreGetDoc,
  firestorePatchDoc,
  getAdminRoleFromFirestore,
  type CommitWriteOp,
} from '../../../../shared/firebase/firestore-rest';
import { BookingStatusSchema, type RoomBooking } from '../../../../shared/api/contracts/schemas';
import { sanitizePlainText } from '../../../../shared/api/security/security';
import {
  applyFolioCharge,
  enumerateStayNights,
  isValidBookingStatusTransition,
} from '../../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const FolioChargeInputSchema = z.object({
  description: z.string().min(2).max(160),
  amountCents: z
    .number()
    .int()
    .min(-2_000_000)
    .max(5_000_000)
    .refine((v) => v !== 0, { message: 'Folio adjustment cannot be zero.' }),
  category: z.enum(['room', 'dining', 'spa', 'tax', 'payment']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const UpdateBookingSchema = z
  .object({
    status: BookingStatusSchema.optional(),
    earlyCheckIn: z.boolean().optional(),
    lateCheckOut: z.boolean().optional(),
    specialRequests: z.string().max(600).optional(),
    addCharge: FolioChargeInputSchema.optional(),
  })
  .refine(
    (val) =>
      val.status !== undefined ||
      val.earlyCheckIn !== undefined ||
      val.lateCheckOut !== undefined ||
      val.specialRequests !== undefined ||
      val.addCharge !== undefined,
    { message: 'At least one booking field or folio charge must be supplied for update.' }
  );

const HOTEL_OPS_ROLES = new Set([
  'receptionist',
  'concierge',
  'housekeeping',
  'branch_manager',
  'hotel_manager',
  'tenant_owner',
  'super_admin',
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = Date.now();
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`bookings-patch:${ip}`, 30, 60_000);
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

  const { id } = await context.params;
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: 'Invalid booking id' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = UpdateBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid booking update', issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const [existing, adminRole] = await Promise.all([
      firestoreGetDoc<RoomBooking & { ownerUid?: string }>(`room_bookings/${id}`, identity.token),
      getAdminRoleFromFirestore(identity.uid, identity.token),
    ]);
    if (!existing) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const isHotelStaff = Boolean(adminRole && HOTEL_OPS_ROLES.has(adminRole));
    const isOwner = existing.ownerUid === identity.uid;
    if (!isHotelStaff && !isOwner) {
      return NextResponse.json({ error: 'Insufficient permissions to update this booking' }, { status: 403 });
    }

    const isTerminal = existing.status === 'cancelled' || existing.status === 'checked_out';
    if (isTerminal && !isHotelStaff) {
      return NextResponse.json(
        { error: `Booking is ${existing.status} and cannot be modified.` },
        { status: 409 }
      );
    }

    if (parsed.data.status !== undefined) {
      if (!isValidBookingStatusTransition(existing.status, parsed.data.status, isHotelStaff)) {
        return NextResponse.json(
          {
            error: isHotelStaff
              ? `Cannot transition suite booking from ${existing.status} to ${parsed.data.status}.`
              : 'Guests may only cancel confirmed stays prior to check-in.',
          },
          { status: 409 }
        );
      }
    }

    if (parsed.data.addCharge !== undefined && !isHotelStaff) {
      return NextResponse.json(
        { error: 'Only hotel operations staff may post itemized folio charges or adjustments.' },
        { status: 403 }
      );
    }

    const patchData: Record<string, unknown> = {
      updatedAt: FIRESTORE_SERVER_TIMESTAMP,
    };
    const regularMask: string[] = [];

    if (parsed.data.status !== undefined) {
      patchData.status = parsed.data.status;
      regularMask.push('status');
    }
    if (parsed.data.earlyCheckIn !== undefined) {
      patchData.earlyCheckIn = parsed.data.earlyCheckIn;
      regularMask.push('earlyCheckIn');
    }
    if (parsed.data.lateCheckOut !== undefined) {
      patchData.lateCheckOut = parsed.data.lateCheckOut;
      regularMask.push('lateCheckOut');
    }
    if (parsed.data.specialRequests !== undefined) {
      patchData.specialRequests = sanitizePlainText(parsed.data.specialRequests);
      regularMask.push('specialRequests');
    }
    if (parsed.data.addCharge !== undefined) {
      try {
        const applied = applyFolioCharge(existing.folio, existing.totalCents, {
          description: sanitizePlainText(parsed.data.addCharge.description),
          amountCents: parsed.data.addCharge.amountCents,
          category: parsed.data.addCharge.category,
          date: parsed.data.addCharge.date,
        });
        patchData.folio = applied.nextFolio;
        patchData.totalCents = applied.nextTotalCents;
        regularMask.push('folio', 'totalCents');
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : 'Unable to append folio charge' },
          { status: 409 }
        );
      }
    }

    const shouldReleaseSlots =
      parsed.data.status === 'cancelled' || parsed.data.status === 'checked_out';

    if (shouldReleaseSlots) {
      const nights = enumerateStayNights(existing.checkIn, existing.checkOut);
      const slotPaths = nights.map(
        (nightDate) => `availability_slots/${existing.roomId}_${nightDate.replaceAll('-', '')}`
      );
      const slotChecks = await firestoreBatchGetDocs<{ id: string; ownerUid?: string; status?: string }>(
        slotPaths,
        identity.token
      );

      const releaseOps: CommitWriteOp[] = slotChecks
        .filter((slot): slot is { id: string; ownerUid?: string; status?: string } => Boolean(slot && slot.status === 'held'))
        .map((slot) => ({
          type: 'update',
          path: `availability_slots/${slot.id}`,
          existsPrecondition: true,
          updateMask: ['status'],
          data: {
            status: 'cancelled',
            updatedAt: FIRESTORE_SERVER_TIMESTAMP,
          },
        }));

      const bookingUpdateOp: CommitWriteOp = {
        type: 'update',
        path: `room_bookings/${id}`,
        existsPrecondition: true,
        updateMask: regularMask,
        data: patchData,
      };

      const commitTime = await firestoreCommitWrites([bookingUpdateOp, ...releaseOps], identity.token);
      const regularPatch: Record<string, unknown> = {};
      for (const key of regularMask) {
        if (key in patchData) regularPatch[key] = patchData[key];
      }
      const updated = {
        ...existing,
        ...regularPatch,
        updatedAt: commitTime || new Date().toISOString(),
      };
      return NextResponse.json(
        { item: updated, releasedSlots: releaseOps.length },
        { headers: { 'Server-Timing': `bookings_patch;dur=${Date.now() - startedAt}` } }
      );
    }

    const patched = await firestorePatchDoc<RoomBooking>(
      `room_bookings/${id}`,
      patchData,
      identity.token,
      [...regularMask, 'updatedAt']
    );

    return NextResponse.json(
      { item: { ...existing, ...patched }, releasedSlots: 0 },
      { headers: { 'Server-Timing': `bookings_patch;dur=${Date.now() - startedAt}` } }
    );
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to update booking' }, { status: 500 });
  }
}
