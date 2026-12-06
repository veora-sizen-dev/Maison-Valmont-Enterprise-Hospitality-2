/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp, verifyBearerToken } from '../../../../shared/firebase/admin-auth';
import {
  FIRESTORE_SERVER_TIMESTAMP,
  firestoreCommitWrites,
  getAdminRoleFromFirestore,
} from '../../../../shared/firebase/firestore-rest';
import { sanitizePlainText } from '../../../../shared/api/security/security';
import { generateRecordId } from '../../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const ALLOWED_REFUND_ROLES = new Set([
  'finance',
  'hotel_manager',
  'branch_manager',
  'tenant_owner',
  'super_admin',
]);

const RefundRequestSchema = z.object({
  referenceId: z.string().trim().min(1).max(128),
  branchId: z.string().trim().min(1).max(64).default('paris-flagship'),
  amountCents: z.number().int().positive().max(10_000_000),
  currency: z.enum(['USD', 'EUR', 'GBP', 'CHF', 'AED']).default('USD'),
  reason: z.string().trim().min(3).max(240),
  paymentIntentId: z.string().trim().regex(/^pi_[a-zA-Z0-9_]+$/),
});

export async function POST(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`pay-refund:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified) {
    return NextResponse.json({ error: 'Verified staff authentication required' }, { status: 401 });
  }

  const role = await getAdminRoleFromFirestore(identity.uid, identity.token);
  if (!role || !ALLOWED_REFUND_ROLES.has(role)) {
    return NextResponse.json(
      { error: 'Forbidden: Finance or Management authorization required to issue refunds.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = RefundRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid refund request', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeSecret) {
    return NextResponse.json(
      {
        error: 'Stripe payment gateway is not configured on the server.',
        code: 'STRIPE_NOT_CONFIGURED',
      },
      { status: 503 }
    );
  }

  const data = parsed.data;
  const cleanReferenceId = sanitizePlainText(data.referenceId);
  const cleanReason = sanitizePlainText(data.reason);

  try {
    const stripe = new Stripe(stripeSecret);
    const refund = await stripe.refunds.create({
      payment_intent: data.paymentIntentId,
      amount: data.amountCents,
      reason: 'requested_by_customer',
      metadata: {
        referenceId: cleanReferenceId,
        processedByUid: identity.uid,
        staffReason: cleanReason.slice(0, 200),
      },
    });

    const refundPaymentId = generateRecordId('PAY');
    const auditId = generateRecordId('AUD');
    let persistedPaymentId: string | null = null;
    try {
      await firestoreCommitWrites(
        [
          {
            type: 'create',
            path: `payments/${refundPaymentId}`,
            existsPrecondition: false,
            data: {
              id: refundPaymentId,
              ownerUid: identity.uid,
              referenceId: cleanReferenceId,
              provider: 'stripe',
              type: 'refund',
              amountCents: data.amountCents,
              currency: data.currency,
              status: 'refunded',
              threeDsVerified: true,
              vatCents: 0,
              createdAt: FIRESTORE_SERVER_TIMESTAMP,
            },
          },
          {
            type: 'create',
            path: `audit_logs/${auditId}`,
            existsPrecondition: false,
            data: {
              id: auditId,
              actorUid: identity.uid,
              actorEmail: identity.email || 'staff@maisonvalmont.example',
              actorRole: role,
              action: 'STRIPE_REFUND',
              resource: `${cleanReferenceId}:${data.paymentIntentId}:${refund.id}`.slice(0, 160),
              branchId: data.branchId,
              timestamp: FIRESTORE_SERVER_TIMESTAMP,
            },
          },
        ],
        identity.token
      );
      persistedPaymentId = refundPaymentId;
    } catch {
      // Non-fatal: Stripe refund already succeeded; client updates folio view.
    }

    return NextResponse.json({
      refundId: refund.id,
      persistedPaymentId,
      status: refund.status || 'pending',
      amountCents: data.amountCents,
      currency: data.currency,
      referenceId: cleanReferenceId,
      processedBy: identity.email,
      processedRole: role,
      processedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Stripe refund service failed' },
      { status: 502 }
    );
  }
}
