/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  checkServerRateLimit,
  getClientIp,
  verifyBearerToken,
} from '../../../../shared/firebase/admin-auth';
import { firestoreListCollection } from '../../../../shared/firebase/firestore-rest';
import type { MenuItem } from '../../../../shared/api/contracts/schemas';
import { getBranchById } from '../../../../shared/config/tenants';
import {
  askCulinaryPairingGemini,
  ConciergeAiError,
  getConciergeUsageSnapshot,
} from '../../../../shared/lib/gemini-concierge';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const PairingRequestSchema = z.object({
  branchId: z.string().min(1).max(64).default('paris-flagship'),
  dishId: z.string().max(128).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  dietaryNeeds: z.array(z.string().max(40)).max(8).optional(),
  allergies: z.string().max(240).optional(),
  preference: z.string().max(300).optional(),
  locale: z.string().min(2).max(16).optional(),
});

async function resolveCallerKey(req: NextRequest): Promise<string> {
  const identity = await verifyBearerToken(req).catch(() => null);
  if (identity?.uid) return `uid:${identity.uid}`;
  return `ip:${getClientIp(req)}`;
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`culinary-pairing-ai:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait before requesting another pairing.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = PairingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid pairing request', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const branch = getBranchById(parsed.data.branchId);
  const branchRl = checkServerRateLimit(`concierge-branch:${branch.id}`, 120, 60_000);
  if (!branchRl.allowed) {
    return NextResponse.json(
      { error: 'Culinary pairing desk for this branch is busy. Please retry shortly.' },
      { status: 429, headers: { 'Retry-After': String(branchRl.retryAfterSec) } }
    );
  }

  const callerKey = await resolveCallerKey(req);
  const liveMenu = await firestoreListCollection<MenuItem>('menu_items', {
    pageSize: 80,
    revalidateMs: 60_000,
  }).catch(() => undefined);

  try {
    const recommendation = await askCulinaryPairingGemini({
      branchId: branch.id,
      tenantId: branch.tenantId,
      callerKey,
      dishId: parsed.data.dishId,
      dietaryNeeds: parsed.data.dietaryNeeds,
      allergies: parsed.data.allergies,
      preference: parsed.data.preference,
      locale: parsed.data.locale,
      liveMenu,
    });
    return NextResponse.json(recommendation, {
      headers: {
        'X-RateLimit-Remaining': String(recommendation.usage.callerDailyRemaining),
        'Server-Timing': `concierge_pairing;dur=${Date.now() - startedAt}`,
      },
    });
  } catch (err) {
    if (err instanceof ConciergeAiError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          usage: getConciergeUsageSnapshot(branch.tenantId, callerKey),
        },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: 'Culinary pairing service is temporarily unavailable', code: 'AI_UPSTREAM_ERROR' },
      { status: 500 }
    );
  }
}
