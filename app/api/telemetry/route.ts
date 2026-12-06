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
} from '../../../shared/firebase/admin-auth';
import { getAdminRoleFromFirestore } from '../../../shared/firebase/firestore-rest';
import { logInfo } from '../../../shared/lib/logger';
import {
  buildRumTelemetrySnapshot,
  recordRumTelemetrySample,
} from '../../../shared/lib/telemetry-store';

const TelemetrySchema = z.object({
  name: z.enum(['LCP', 'CLS', 'INP', 'FCP', 'TTFB']),
  value: z.number().min(0).max(120_000),
  rating: z.enum(['good', 'needs-improvement', 'poor']),
  path: z.string().max(120).optional(),
});

const TelemetryBatchSchema = z.object({
  samples: z.array(TelemetrySchema).min(1).max(15),
});

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`rum-get:${ip}`, 30, 60_000);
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

  try {
    const adminRole = await getAdminRoleFromFirestore(identity.uid, identity.token);
    if (!adminRole) {
      return NextResponse.json({ error: 'Staff privileges required to inspect RUM SLO metrics' }, { status: 403 });
    }
    return NextResponse.json(buildRumTelemetrySnapshot());
  } catch {
    return NextResponse.json({ error: 'Unable to verify staff telemetry access' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get('x-request-id') || undefined;
  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`rum:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ accepted: false }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ accepted: false }, { status: 400 });
  }

  const batchParsed = TelemetryBatchSchema.safeParse(body);
  if (batchParsed.success) {
    for (const item of batchParsed.data.samples) {
      const normalizedPath = item.path || '/';
      recordRumTelemetrySample({
        name: item.name,
        value: item.value,
        rating: item.rating,
        path: normalizedPath,
      });
      logInfo('rum.metric', {
        requestId,
        name: item.name,
        value: item.value,
        rating: item.rating,
        path: normalizedPath,
      });
    }
    return NextResponse.json({ accepted: true, count: batchParsed.data.samples.length });
  }

  const parsed = TelemetrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ accepted: false }, { status: 400 });
  }

  const normalizedPath = parsed.data.path || '/';
  recordRumTelemetrySample({
    name: parsed.data.name,
    value: parsed.data.value,
    rating: parsed.data.rating,
    path: normalizedPath,
  });

  logInfo('rum.metric', {
    requestId,
    name: parsed.data.name,
    value: parsed.data.value,
    rating: parsed.data.rating,
    path: normalizedPath,
  });

  return NextResponse.json({ accepted: true, metric: parsed.data.name });
}
