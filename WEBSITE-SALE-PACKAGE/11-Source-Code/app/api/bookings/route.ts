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
  firestoreCommitWrites,
  firestoreGetDoc,
  firestoreListCollection,
  type CommitWriteOp,
} from '../../../shared/firebase/firestore-rest';
import type { Room, RoomBooking } from '../../../shared/api/contracts/schemas';
import { sanitizePlainText } from '../../../shared/api/security/security';
import { verifyTrustedOrigin } from '../../../shared/lib/request-security';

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
  earlyCheckIn: z.boolean().default(false),
  lateCheckOut: z.boolean().default(false),
});

function enumerateStayNights(checkIn: string, checkOut: string): string[] {
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return [];
  }
  const nights: string[] = [];
  const cursor = new Date(start);
  while (cursor < end && nights.length < 60) {
    nights.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return nights;
}

export async function GET(req: NextRequest) {
  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified) {
    return NextResponse.json({ error: 'Verified authentication required' }, { status: 401 });
  }

  try {
    const items = await firestoreListCollection<RoomBooking>('room_bookings', {
      idToken: identity.token,
    });
    return NextResponse.json({ items, total: items.length });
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
    const room = await firestoreGetDoc<Room>(`rooms/${parsed.data.roomId}`);
    if (!room) {
      return NextResponse.json({ error: `Suite not found: ${parsed.data.roomId}` }, { status: 404 });
    }
    if (parsed.data.guestsCount > room.maxGuests) {
      return NextResponse.json(
        { error: `Suite capacity exceeded (max ${room.maxGuests} guests)` },
        { status: 400 }
      );
    }

    const plan = room.ratePlans?.find((rp) => rp.id === parsed.data.ratePlanId) ?? room.ratePlans?.[0];
    const extrasCents = parsed.data.extras.length * 6500;
    const subtotalCents =
      Math.round(room.baseRateCents * (plan?.priceMultiplier ?? 1) * nights.length) + extrasCents;
    const taxesCents = Math.round(subtotalCents * 0.12);
    const totalCents = subtotalCents + taxesCents;

    const id = `BKG-${Date.now()}`;
    const confirmationCode = `MV-${Date.now().toString(36).toUpperCase()}`;

    const slotOps: CommitWriteOp[] = nights.map((nightDate) => {
      const slotId = `${room.id}_${nightDate.replaceAll('-', '')}`;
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
        extras: parsed.data.extras.map((e) => sanitizePlainText(e)),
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
            id: `FOL-${Date.now()}`,
            description: `${room.name} (${nights.length} night${nights.length > 1 ? 's' : ''})`,
            amountCents: subtotalCents,
            date: parsed.data.checkIn,
            category: 'room',
          },
          {
            id: `FOL-TAX-${Date.now()}`,
            description: 'Occupancy & hospitality taxes',
            amountCents: taxesCents,
            date: parsed.data.checkIn,
            category: 'tax',
          },
        ],
        createdAt: FIRESTORE_SERVER_TIMESTAMP,
      },
    };

    await firestoreCommitWrites([...slotOps, bookingOp], identity.token);

    const created = await firestoreGetDoc<RoomBooking>(`room_bookings/${id}`, identity.token);
    return NextResponse.json(
      {
        item: created ?? { ...bookingOp.data, id, createdAt: new Date().toISOString() },
      },
      { status: 201 }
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
