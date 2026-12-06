/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyBearerToken } from '../../../shared/firebase/admin-auth';
import {
  FIRESTORE_SERVER_TIMESTAMP,
  FirestoreRestError,
  firestoreCreateDoc,
  firestoreGetDoc,
  firestoreListCollection,
} from '../../../shared/firebase/firestore-rest';
import { verifyTrustedOrigin } from '../../../shared/lib/request-security';

const ErasureRequestBodySchema = z.object({
  confirm: z.literal(true),
});

export async function GET(req: NextRequest) {
  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified) {
    return NextResponse.json({ error: 'Verified authentication required' }, { status: 401 });
  }

  try {
    const [publicProfile, privateProfile, orders, reservations, bookings] = await Promise.all([
      firestoreGetDoc(`users/${identity.uid}`, identity.token),
      firestoreGetDoc(`users_private/${identity.uid}`, identity.token),
      firestoreListCollection('orders', { idToken: identity.token }),
      firestoreListCollection('table_reservations', { idToken: identity.token }),
      firestoreListCollection('room_bookings', { idToken: identity.token }),
    ]);

    return NextResponse.json({
      exportedAt: new Date().toISOString(),
      uid: identity.uid,
      publicProfile,
      privateProfile,
      orders,
      reservations,
      bookings,
    });
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 502 });
    }
    return NextResponse.json({ error: 'Unable to export personal data' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified || !identity.email) {
    return NextResponse.json({ error: 'Verified authentication required' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = ErasureRequestBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Explicit erasure confirmation required' }, { status: 400 });
  }

  try {
    const id = `ERS-${Date.now()}`;
    const created = await firestoreCreateDoc(
      'erasure_requests',
      id,
      {
        id,
        ownerUid: identity.uid,
        email: identity.email,
        status: 'pending',
        requestedAt: FIRESTORE_SERVER_TIMESTAMP,
      },
      identity.token
    );
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to record erasure request' }, { status: 500 });
  }
}
