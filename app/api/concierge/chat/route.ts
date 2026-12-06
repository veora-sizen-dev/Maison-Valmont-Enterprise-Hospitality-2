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
import type { MenuItem, Room } from '../../../../shared/api/contracts/schemas';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';
import {
  askConciergeGemini,
  ConciergeAiError,
  CONCIERGE_GEMINI_MODEL,
  getConciergeUsageSnapshot,
} from '../../../../shared/lib/gemini-concierge';
import { getBranchById } from '../../../../shared/config/tenants';

const ConciergeChatRequestSchema = z.object({
  tenantId: z.string().min(1).max(64).default('valmont-group'),
  branchId: z.string().min(1).max(64).default('paris-flagship'),
  message: z.string().trim().min(1).max(1000),
  locale: z.string().min(2).max(16).optional(),
  history: z
    .array(
      z.object({
        sender: z.enum(['guest', 'concierge']),
        text: z.string().trim().min(1).max(1000),
      })
    )
    .max(12)
    .optional(),
});

async function resolveCallerKey(req: NextRequest): Promise<string> {
  const identity = await verifyBearerToken(req).catch(() => null);
  if (identity?.uid) return `uid:${identity.uid}`;
  return `ip:${getClientIp(req)}`;
}

export async function GET(req: NextRequest) {
  const branchId = req.nextUrl.searchParams.get('branchId') || 'paris-flagship';
  const branch = getBranchById(branchId);
  const callerKey = await resolveCallerKey(req);
  const configured = Boolean(
    process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
  );
  const usage = getConciergeUsageSnapshot(branch.tenantId, callerKey);

  return NextResponse.json({
    configured,
    model: CONCIERGE_GEMINI_MODEL,
    branchId: branch.id,
    usage,
  });
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`concierge-ai:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait before sending another inquiry.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = ConciergeChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid concierge inquiry fields', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { branchId, message, locale, history } = parsed.data;
  const branch = getBranchById(branchId);
  const branchRateLimit = checkServerRateLimit(`concierge-branch:${branch.id}`, 120, 60_000);
  if (!branchRateLimit.allowed) {
    return NextResponse.json(
      { error: 'Concierge service for this branch is temporarily busy. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(branchRateLimit.retryAfterSec) } }
    );
  }

  const callerKey = await resolveCallerKey(req);

  // Best-effort live catalog enrichment (60s server TTL); falls back to curated branch defaults if unreachable.
  const [liveMenu, liveRooms] = await Promise.all([
    firestoreListCollection<MenuItem>('menu_items', { pageSize: 80, revalidateMs: 60_000 }).catch(() => undefined),
    firestoreListCollection<Room>('rooms', { pageSize: 50, revalidateMs: 60_000 }).catch(() => undefined),
  ]);

  try {
    const result = await askConciergeGemini({
      branchId: branch.id,
      tenantId: branch.tenantId,
      callerKey,
      message,
      locale,
      history,
      liveMenu,
      liveRooms,
    });
    return NextResponse.json(result, {
      headers: {
        'X-RateLimit-Remaining': String(result.usage.callerDailyRemaining),
        'Server-Timing': `concierge_chat;dur=${Date.now() - startedAt}`,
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
      { error: 'Concierge service is temporarily unavailable', code: 'AI_UPSTREAM_ERROR' },
      { status: 500 }
    );
  }
}
