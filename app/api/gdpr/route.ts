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
  firestoreDeleteDoc,
  firestoreGetDoc,
  firestoreListCollection,
  firestorePatchDoc,
  firestoreQueryByField,
  getAdminRoleFromFirestore,
} from '../../../shared/firebase/firestore-rest';
import { generateRecordId } from '../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../shared/lib/request-security';

const ErasureRequestBodySchema = z.object({
  confirm: z.literal(true),
});

const ResolveErasureBodySchema = z.object({
  requestId: z.string().min(4).max(120).regex(/^[a-zA-Z0-9_-]+$/),
  status: z.enum(['completed']),
});

const STATUTORY_RETAINED_COLLECTIONS = ['orders', 'room_bookings', 'payments'] as const;

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`gdpr-get:${ip}`, 15, 60_000);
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

  const scope = req.nextUrl.searchParams.get('scope');
  if (scope === 'admin') {
    try {
      const adminRole = await getAdminRoleFromFirestore(identity.uid, identity.token);
      if (adminRole !== 'super_admin' && adminRole !== 'tenant_owner') {
        return NextResponse.json(
          { error: 'Super Admin or Tenant Owner privileges required for DPO erasure queue' },
          { status: 403 }
        );
      }
      const requests = await firestoreListCollection<Record<string, unknown>>('erasure_requests', {
        idToken: identity.token,
        pageSize: 100,
      });
      return NextResponse.json({ requests, total: requests.length });
    } catch (err) {
      if (err instanceof FirestoreRestError) {
        return NextResponse.json(
          { error: err.message, code: err.code },
          { status: err.status === 403 ? 403 : 502 }
        );
      }
      return NextResponse.json({ error: 'Unable to load erasure queue' }, { status: 500 });
    }
  }

  try {
    const safeQuery = (col: string) =>
      firestoreQueryByField<Record<string, unknown>>(col, 'ownerUid', identity.uid, {
        idToken: identity.token,
      }).catch(() => []);

    const [
      publicProfile,
      privateProfile,
      orders,
      reservations,
      bookings,
      conciergeRequests,
      conciergeThreads,
      giftVouchers,
      bundleQuotes,
      eventRsvps,
      contactInquiries,
      erasureRequests,
    ] = await Promise.all([
      firestoreGetDoc(`users/${identity.uid}`, identity.token),
      firestoreGetDoc(`users_private/${identity.uid}`, identity.token),
      safeQuery('orders'),
      safeQuery('table_reservations'),
      safeQuery('room_bookings'),
      safeQuery('concierge_requests'),
      safeQuery('concierge_threads'),
      safeQuery('gift_vouchers'),
      safeQuery('bundle_quotes'),
      safeQuery('event_rsvps'),
      safeQuery('contact_inquiries'),
      safeQuery('erasure_requests'),
    ]);

    return NextResponse.json({
      exportedAt: new Date().toISOString(),
      uid: identity.uid,
      publicProfile,
      privateProfile,
      orders,
      reservations,
      bookings,
      conciergeRequests,
      conciergeThreads,
      giftVouchers,
      bundleQuotes,
      eventRsvps,
      contactInquiries,
      erasureRequests,
      statutoryRetentionNotice:
        'Tax, invoicing, and hospitality ledger records (orders, room_bookings, payments) are retained per GDPR Article 17(3)(b).',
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

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`gdpr-post:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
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
    const id = generateRecordId('ERS');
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

export async function DELETE(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`gdpr-delete:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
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
    return NextResponse.json({ error: 'Explicit erasure confirmation ({ confirm: true }) required' }, { status: 400 });
  }

  try {
    const erasedCollections: string[] = [];
    let erasedRecordsCount = 0;

    // 1. Delete mutable user profile & private security documents directly owned by caller
    await Promise.all([
      firestoreDeleteDoc(`users_private/${identity.uid}`, identity.token).then(() => {
        erasedCollections.push('users_private');
        erasedRecordsCount += 1;
      }),
      firestoreDeleteDoc(`users/${identity.uid}`, identity.token).then(() => {
        erasedCollections.push('users');
        erasedRecordsCount += 1;
      }),
    ]);

    // 2. Delete owner-deletable bundle quotes
    const quotes = await firestoreQueryByField<{ id: string }>(
      'bundle_quotes',
      'ownerUid',
      identity.uid,
      { idToken: identity.token }
    ).catch(() => []);
    if (quotes.length > 0) {
      await Promise.all(
        quotes.map((q) => firestoreDeleteDoc(`bundle_quotes/${q.id}`, identity.token).catch(() => undefined))
      );
      erasedCollections.push('bundle_quotes');
      erasedRecordsCount += quotes.length;
    }

    // 3. Record Article 17 audit trail for statutory DPO review
    const requestId = generateRecordId('ERS');
    const requestDoc = await firestoreCreateDoc(
      'erasure_requests',
      requestId,
      {
        id: requestId,
        ownerUid: identity.uid,
        email: identity.email,
        status: 'pending',
        requestedAt: FIRESTORE_SERVER_TIMESTAMP,
      },
      identity.token
    );

    return NextResponse.json({
      deleted: true,
      erasedRecordsCount,
      erasedCollections,
      retainedStatutoryCollections: [...STATUTORY_RETAINED_COLLECTIONS],
      dpoFollowupRequest: requestDoc,
      privacyNote:
        'Mutable profile and preference data removed immediately. Statutory financial ledgers (orders, room_bookings, payments) are retained per GDPR Article 17(3)(b).',
    });
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to execute GDPR deletion' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`gdpr-patch:${ip}`, 20, 60_000);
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

  const parsed = ResolveErasureBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid erasure resolution payload', issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const adminRole = await getAdminRoleFromFirestore(identity.uid, identity.token);
    if (adminRole !== 'super_admin' && adminRole !== 'tenant_owner') {
      return NextResponse.json(
        { error: 'Super Admin or Tenant Owner privileges required to resolve GDPR requests' },
        { status: 403 }
      );
    }

    const existing = await firestoreGetDoc<{ id: string; ownerUid?: string; status?: string }>(
      `erasure_requests/${parsed.data.requestId}`,
      identity.token
    );
    if (!existing) {
      return NextResponse.json({ error: 'Erasure request not found' }, { status: 404 });
    }

    if (existing.ownerUid) {
      await Promise.all([
        firestoreDeleteDoc(`users_private/${existing.ownerUid}`, identity.token).catch(() => undefined),
        firestoreDeleteDoc(`users/${existing.ownerUid}`, identity.token).catch(() => undefined),
      ]);
    }

    const updated = await firestorePatchDoc(
      `erasure_requests/${parsed.data.requestId}`,
      {
        status: parsed.data.status,
        updatedAt: FIRESTORE_SERVER_TIMESTAMP,
      },
      identity.token,
      ['status', 'updatedAt']
    );

    return NextResponse.json({ request: updated });
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to resolve erasure request' }, { status: 500 });
  }
}
