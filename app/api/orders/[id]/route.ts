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
import { OrderStatusSchema, type Order } from '../../../../shared/api/contracts/schemas';
import { isValidOrderStatusTransition } from '../../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const UpdateOrderSchema = z.object({
  status: OrderStatusSchema,
});

const DINING_STAFF_ROLES = new Set([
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
  const startedAt = Date.now();
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`orders-patch:${ip}`, 40, 60_000);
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
    return NextResponse.json({ error: 'Invalid order id' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = UpdateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status update', issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const [existing, adminRole] = await Promise.all([
      firestoreGetDoc<Order & { ownerUid?: string }>(`orders/${id}`, identity.token),
      getAdminRoleFromFirestore(identity.uid, identity.token),
    ]);

    if (!existing) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const isDiningStaff = Boolean(adminRole && DINING_STAFF_ROLES.has(adminRole));
    const isOwner = existing.ownerUid === identity.uid;
    if (!isDiningStaff && !isOwner) {
      return NextResponse.json({ error: 'Insufficient permissions to modify this order' }, { status: 403 });
    }

    if (!isValidOrderStatusTransition(existing.status, parsed.data.status, isDiningStaff)) {
      return NextResponse.json(
        {
          error: isDiningStaff
            ? `Cannot transition order from ${existing.status} to ${parsed.data.status}.`
            : 'Guests may only cancel active orders before completion.',
        },
        { status: 409 }
      );
    }

    const patched = await firestorePatchDoc<Order>(
      `orders/${id}`,
      {
        status: parsed.data.status,
        updatedAt: FIRESTORE_SERVER_TIMESTAMP,
      },
      identity.token,
      ['status', 'updatedAt']
    );

    return NextResponse.json(
      { item: { ...existing, ...patched } },
      { headers: { 'Server-Timing': `orders_patch;dur=${Date.now() - startedAt}` } }
    );
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to update order' }, { status: 500 });
  }
}
