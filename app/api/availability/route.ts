/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp } from '../../../shared/firebase/admin-auth';
import {
  FirestoreRestError,
  firestoreQueryByField,
  firestoreQueryCompound,
} from '../../../shared/firebase/firestore-rest';
import {
  enumerateStayNights,
  findUnavailableRoomIdsForRange,
} from '../../../shared/lib/hospitality-math';

const AvailabilityQuerySchema = z.object({
  branchId: z.string().min(1).max(64).default('paris-flagship'),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

interface AvailabilitySlotDoc {
  id: string;
  branchId?: string;
  resourceType?: string;
  resourceId: string;
  startDate: string;
  status: string;
}

export async function GET(req: NextRequest) {
  const startedAt = Date.now();
  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`availability-get:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const parsed = AvailabilityQuerySchema.safeParse({
    branchId: req.nextUrl.searchParams.get('branchId') || 'paris-flagship',
    checkIn: req.nextUrl.searchParams.get('checkIn') || '',
    checkOut: req.nextUrl.searchParams.get('checkOut') || '',
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Valid branchId, checkIn (YYYY-MM-DD), and checkOut (YYYY-MM-DD) are required', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const nights = enumerateStayNights(parsed.data.checkIn, parsed.data.checkOut);
  if (nights.length === 0) {
    return NextResponse.json(
      { error: 'checkOut date must be after checkIn date (maximum 60 nights).' },
      { status: 400 }
    );
  }

  try {
    let slots: AvailabilitySlotDoc[];
    try {
      slots = await firestoreQueryCompound<AvailabilitySlotDoc>(
        'availability_slots',
        [
          { field: 'branchId', op: 'EQUAL', value: parsed.data.branchId },
          { field: 'status', op: 'EQUAL', value: 'held' },
          { field: 'startDate', op: 'GREATER_THAN_OR_EQUAL', value: parsed.data.checkIn },
          { field: 'startDate', op: 'LESS_THAN', value: parsed.data.checkOut },
        ],
        { limitCount: 300 }
      );
    } catch (err) {
      if (err instanceof FirestoreRestError && err.code === 'FAILED_PRECONDITION') {
        slots = await firestoreQueryByField<AvailabilitySlotDoc>(
          'availability_slots',
          'branchId',
          parsed.data.branchId,
          { limitCount: 300 }
        );
      } else {
        throw err;
      }
    }

    const unavailableRoomIds = findUnavailableRoomIdsForRange(
      slots,
      parsed.data.branchId,
      parsed.data.checkIn,
      parsed.data.checkOut
    );

    return NextResponse.json(
      {
        branchId: parsed.data.branchId,
        checkIn: parsed.data.checkIn,
        checkOut: parsed.data.checkOut,
        nights: nights.length,
        unavailableRoomIds,
        heldSlotCount: slots.filter((s) => s.status === 'held').length,
        source: 'firestore',
        checkedAt: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30',
          'Server-Timing': `availability;dur=${Date.now() - startedAt}`,
        },
      }
    );
  } catch (err) {
    const message = err instanceof FirestoreRestError ? err.message : 'Unable to query availability slots';
    return NextResponse.json(
      {
        branchId: parsed.data.branchId,
        checkIn: parsed.data.checkIn,
        checkOut: parsed.data.checkOut,
        nights: nights.length,
        unavailableRoomIds: [],
        heldSlotCount: 0,
        source: 'degraded',
        warning: message,
        checkedAt: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Server-Timing': `availability;dur=${Date.now() - startedAt}`,
        },
      }
    );
  }
}
