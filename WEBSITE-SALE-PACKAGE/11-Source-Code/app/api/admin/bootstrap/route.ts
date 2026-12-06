/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  checkServerRateLimit,
  getClientIp,
  verifyBearerToken,
} from '../../../../shared/firebase/admin-auth';
import {
  FIRESTORE_SERVER_TIMESTAMP,
  FirestoreRestError,
  firestoreCommitWrites,
  firestoreGetDoc,
} from '../../../../shared/firebase/firestore-rest';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const BootstrapSchema = z.object({
  tenantId: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .default('valmont-group'),
  setupSecret: z.string().max(128).optional(),
});

function timingSafeMatch(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export async function GET() {
  try {
    const lock = await firestoreGetDoc<{ initialized?: boolean; tenantId?: string; createdAt?: string }>(
      'system/bootstrap'
    );
    return NextResponse.json({
      initialized: Boolean(lock?.initialized),
      tenantId: lock?.tenantId || null,
      setupSecretRequired: Boolean(process.env.ADMIN_BOOTSTRAP_SECRET?.trim()),
    });
  } catch (err) {
    return NextResponse.json(
      {
        initialized: false,
        setupSecretRequired: Boolean(process.env.ADMIN_BOOTSTRAP_SECRET?.trim()),
        error: err instanceof Error ? err.message : 'Unable to check bootstrap state',
      },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`bootstrap:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many bootstrap attempts. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified || !identity.email) {
    return NextResponse.json(
      { error: 'Email-verified Firebase sign-in is required to initialize the workspace.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = BootstrapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid tenant configuration', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const configuredSecret = process.env.ADMIN_BOOTSTRAP_SECRET?.trim();
  if (configuredSecret) {
    if (!parsed.data.setupSecret || !timingSafeMatch(parsed.data.setupSecret.trim(), configuredSecret)) {
      return NextResponse.json(
        { error: 'Invalid or missing ADMIN_BOOTSTRAP_SECRET.' },
        { status: 403 }
      );
    }
  }

  try {
    const existingLock = await firestoreGetDoc('system/bootstrap', identity.token);
    if (existingLock) {
      return NextResponse.json(
        { error: 'Workspace owner is already initialized.' },
        { status: 409 }
      );
    }

    await firestoreCommitWrites(
      [
        {
          type: 'create',
          path: `admins/${identity.uid}`,
          existsPrecondition: false,
          data: {
            uid: identity.uid,
            email: identity.email,
            role: 'tenant_owner',
            tenantId: parsed.data.tenantId,
            active: true,
            grantedAt: FIRESTORE_SERVER_TIMESTAMP,
          },
        },
        {
          type: 'create',
          path: 'system/bootstrap',
          existsPrecondition: false,
          data: {
            id: 'bootstrap',
            tenantId: parsed.data.tenantId,
            initialized: true,
            createdAt: FIRESTORE_SERVER_TIMESTAMP,
          },
        },
      ],
      identity.token
    );

    return NextResponse.json(
      {
        initialized: true,
        tenantId: parsed.data.tenantId,
        ownerUid: identity.uid,
        role: 'tenant_owner',
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof FirestoreRestError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status === 409 ? 409 : err.status === 403 ? 403 : 502 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Bootstrap commit failed' },
      { status: 500 }
    );
  }
}
