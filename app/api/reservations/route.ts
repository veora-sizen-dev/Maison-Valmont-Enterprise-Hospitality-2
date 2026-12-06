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
  firestoreListCollection,
  firestoreQueryByField,
  getAdminRoleFromFirestore,
} from '../../../shared/firebase/firestore-rest';
import type { TableReservation } from '../../../shared/api/contracts/schemas';
import { sanitizePlainText } from '../../../shared/api/security/security';
import { generateRecordId } from '../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../shared/lib/request-security';

const DINING_READ_ROLES = new Set([
  'waiter_host',
  'kitchen',
  'concierge',
  'branch_manager',
  'finance',
  'tenant_owner',
  'super_admin',
]);

const CreateReservationSchema = z.object({
  tenantId: z.string().min(1).max(64).default('valmont-group'),
  branchId: z.string().min(1).max(64),
  guestName: z.string().min(1).max(120),
  guestEmail: z.string().email().max(180),
  guestPhone: z.string().min(5).max(32),
  partySize: z.number().int().min(1).max(20),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().min(4).max(10),
  seatingArea: z.enum(['Main Dining', 'Courtyard Terrace', 'Chef Counter', 'Private Salon']),
  tableId: z.string().max(64).optional(),
  occasion: z.string().max(160).optional(),
  reminderOptIn: z.boolean().default(true),
  status: z.enum(['confirmed', 'waitlist']).default('confirmed'),
});

export async function GET(req: NextRequest) {
  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified) {
    return NextResponse.json({ error: 'Verified authentication required' }, { status: 401 });
  }

  try {
    const adminRole = await getAdminRoleFromFirestore(identity.uid, identity.token);
    const isStaff = Boolean(adminRole && DINING_READ_ROLES.has(adminRole));
    const items = isStaff
      ? await firestoreListCollection<TableReservation>('table_reservations', {
          idToken: identity.token,
        })
      : await firestoreQueryByField<TableReservation>('table_reservations', 'ownerUid', identity.uid, {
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
    return NextResponse.json({ error: 'Unable to load reservations' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`reservations:${ip}`, 30, 60_000);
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

  const parsed = CreateReservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid reservation fields', issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const id = generateRecordId('RES');
    const record: Record<string, unknown> = {
      id,
      ownerUid: identity.uid,
      tenantId: parsed.data.tenantId,
      branchId: parsed.data.branchId,
      guestName: sanitizePlainText(parsed.data.guestName),
      guestEmail: parsed.data.guestEmail.trim(),
      guestPhone: parsed.data.guestPhone.trim(),
      partySize: parsed.data.partySize,
      date: parsed.data.date,
      timeSlot: parsed.data.timeSlot,
      seatingArea: parsed.data.seatingArea,
      ...(parsed.data.tableId ? { tableId: parsed.data.tableId } : {}),
      ...(parsed.data.occasion ? { occasion: sanitizePlainText(parsed.data.occasion) } : {}),
      reminderOptIn: parsed.data.reminderOptIn,
      status: parsed.data.status,
      createdAt: FIRESTORE_SERVER_TIMESTAMP,
    };

    const created = await firestoreCreateDoc<TableReservation>(
      'table_reservations',
      id,
      record,
      identity.token
    );
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json({ error: 'Unable to create reservation' }, { status: 500 });
  }
}
