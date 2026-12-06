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
  firestoreGetDoc,
  firestorePatchDoc,
  getAdminRoleFromFirestore,
} from '../../../../shared/firebase/firestore-rest';
import { ReservationStatusSchema, type TableReservation } from '../../../../shared/api/contracts/schemas';
import { isValidReservationStatusTransition } from '../../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const UpdateReservationSchema = z.object({
  status: ReservationStatusSchema,
});

const DINING_SERVICE_ROLES = new Set([
  'waiter_host',
  'kitchen',
  'concierge',
  'branch_manager',
  'tenant_owner',
  'super_admin',
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`reservations-patch:${ip}`, 40, 60_000);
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
    return NextResponse.json({ error: 'Invalid reservation id' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = UpdateReservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid reservation update', issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const [existing, adminRole] = await Promise.all([
      firestoreGetDoc<TableReservation & { ownerUid?: string }>(`table_reservations/${id}`, identity.token),
      getAdminRoleFromFirestore(identity.uid, identity.token),
    ]);
    if (!existing) {
      return NextResponse.json({ error: 'Reservation not found' }, { status: 404 });
    }

    const isDiningStaff = Boolean(adminRole && DINING_SERVICE_ROLES.has(adminRole));
    const isOwner = existing.ownerUid === identity.uid;
    if (!isDiningStaff && !isOwner) {
      return NextResponse.json({ error: 'Insufficient permissions to modify this reservation' }, { status: 403 });
    }

    if (!isValidReservationStatusTransition(existing.status, parsed.data.status, isDiningStaff)) {
      return NextResponse.json(
        {
          error: isDiningStaff
            ? `Cannot transition table reservation from ${existing.status} to ${parsed.data.status}.`
            : 'Guests may only cancel active reservations prior to seating.',
        },
        { status: 409 }
      );
    }

    const updated = await firestorePatchDoc<TableReservation>(
      `table_reservations/${id}`,
      {
        status: parsed.data.status,
        updatedAt: FIRESTORE_SERVER_TIMESTAMP,
      },
      identity.token,
      ['status', 'updatedAt']
    );

    return NextResponse.json({ item: updated });
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to update reservation' }, { status: 500 });
  }
}
