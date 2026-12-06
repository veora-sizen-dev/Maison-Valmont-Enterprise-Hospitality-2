/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { checkServerRateLimit, getClientIp, verifyBearerToken } from '../../../shared/firebase/admin-auth';
import {
  FIRESTORE_SERVER_TIMESTAMP,
  FirestoreRestError,
  firestoreCreateDoc,
  firestoreListCollection,
} from '../../../shared/firebase/firestore-rest';
import { OfferSchema, type Offer } from '../../../shared/api/contracts/schemas';
import { verifyTrustedOrigin } from '../../../shared/lib/request-security';

export async function GET(req: NextRequest) {
  try {
    const domain = req.nextUrl.searchParams.get('domain');
    const items = await firestoreListCollection<Offer>('offers');
    const filtered = items.filter((offer) => (!domain || offer.domain === domain));
    return NextResponse.json({ items: filtered, total: filtered.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to load offers catalog' },
      { status: 502 }
    );
  }
}

export async function POST(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`offers-post:${ip}`, 30, 60_000);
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

  const parsed = OfferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid offer payload', issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const created = await firestoreCreateDoc<Offer>(
      'offers',
      parsed.data.id,
      { ...parsed.data, updatedAt: FIRESTORE_SERVER_TIMESTAMP },
      identity.token
    );
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : err.status === 409 ? 409 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to create offer' }, { status: 500 });
  }
}
