/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp, verifyBearerToken } from '../../../../shared/firebase/admin-auth';
import { getAdminRoleFromFirestore } from '../../../../shared/firebase/firestore-rest';
import {
  ConciergeAiError,
  askAdminShiftBriefingGemini,
  askReviewReplyGemini,
} from '../../../../shared/lib/gemini-concierge';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const COPILOT_STAFF_ROLES = new Set([
  'waiter_host',
  'kitchen',
  'receptionist',
  'housekeeping',
  'concierge',
  'marketing',
  'finance',
  'branch_manager',
  'hotel_manager',
  'tenant_owner',
  'super_admin',
]);

const ShiftBriefingSchema = z.object({
  mode: z.literal('shift_briefing'),
  branchId: z.string().min(1).max(64).default('paris-flagship'),
  tenantId: z.string().min(1).max(64).default('valmont-group'),
  locale: z.string().min(2).max(12).default('en'),
  openOrdersCount: z.number().int().min(0).max(5000),
  pendingReservationsCount: z.number().int().min(0).max(5000),
  activeStaysCount: z.number().int().min(0).max(5000),
  occupancyPercent: z.number().int().min(0).max(100),
  grossRevenueCents: z.number().int().min(0).max(1_000_000_000),
  currency: z.enum(['USD', 'EUR', 'GBP', 'CHF', 'AED']).default('USD'),
  lowStockItems: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        quantity: z.number().min(0),
        reorderPoint: z.number().min(0),
        unit: z.string().min(1).max(20),
      })
    )
    .max(20)
    .default([]),
});

const ReviewReplySchema = z.object({
  mode: z.literal('review_reply'),
  branchId: z.string().min(1).max(64).default('paris-flagship'),
  tenantId: z.string().min(1).max(64).default('valmont-group'),
  authorName: z.string().min(1).max(80),
  rating: z.number().int().min(1).max(5),
  domain: z.enum(['dining', 'hotel', 'spa']).default('dining'),
  title: z.string().min(1).max(160),
  comment: z.string().min(1).max(900),
});

const CopilotRequestSchema = z.discriminatedUnion('mode', [
  ShiftBriefingSchema,
  ReviewReplySchema,
]);

export async function POST(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`admin-copilot:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded for Operations AI Copilot.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const identity = await verifyBearerToken(req);
  if (!identity || !identity.emailVerified) {
    return NextResponse.json({ error: 'Verified staff authentication required' }, { status: 401 });
  }

  const role = await getAdminRoleFromFirestore(identity.uid, identity.token);
  if (!role || !COPILOT_STAFF_ROLES.has(role)) {
    return NextResponse.json(
      { error: 'Staff operations permission required to invoke Admin AI Copilot.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = CopilotRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid copilot request', issues: parsed.error.issues }, { status: 400 });
  }

  try {
    if (parsed.data.mode === 'shift_briefing') {
      const result = await askAdminShiftBriefingGemini({
        ...parsed.data,
        callerKey: identity.uid,
      });
      return NextResponse.json(result);
    }

    const result = await askReviewReplyGemini({
      ...parsed.data,
      callerKey: identity.uid,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ConciergeAiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Admin AI Copilot failed' },
      { status: 500 }
    );
  }
}
