/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyBearerToken } from '../../../../shared/firebase/admin-auth';
import {
  FIRESTORE_SERVER_TIMESTAMP,
  FirestoreRestError,
  firestoreGetDoc,
  firestorePatchDoc,
} from '../../../../shared/firebase/firestore-rest';
import { BookingStatusSchema, type RoomBooking } from '../../../../shared/api/contracts/schemas';
import { sanitizePlainText } from '../../../../shared/api/security/security';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const UpdateBookingSchema = z.object({
  status: BookingStatusSchema.optional(),
  earlyCheckIn: z.boolean().optional(),
  lateCheckOut: z.boolean().optional(),
  specialRequests: z.string().max(600).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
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
    const existing = await firestoreGetDoc<RoomBooking & { ownerUid?: string }>(
      `room_bookings/${id}`,
      identity.token
    );
    if (!existing) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const patchData: Record<string, unknown> = {
      updatedAt: FIRESTORE_SERVER_TIMESTAMP,
    };
    const mask: string[] = ['updatedAt'];

    if (parsed.data.status !== undefined) {
      patchData.status = parsed.data.status;
      mask.push('status');
    }
    if (parsed.data.earlyCheckIn !== undefined) {
      patchData.earlyCheckIn = parsed.data.earlyCheckIn;
      mask.push('earlyCheckIn');
    }
    if (parsed.data.lateCheckOut !== undefined) {
      patchData.lateCheckOut = parsed.data.lateCheckOut;
      mask.push('lateCheckOut');
    }
    if (parsed.data.specialRequests !== undefined) {
      patchData.specialRequests = sanitizePlainText(parsed.data.specialRequests);
      mask.push('specialRequests');
    }

    const updated = await firestorePatchDoc<RoomBooking>(
      `room_bookings/${id}`,
      patchData,
      identity.token,
      mask
    );

    return NextResponse.json({ item: updated });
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
