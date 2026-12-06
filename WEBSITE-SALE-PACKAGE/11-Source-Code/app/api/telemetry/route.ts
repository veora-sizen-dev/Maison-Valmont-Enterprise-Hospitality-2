/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp } from '../../../shared/firebase/admin-auth';
import { logInfo } from '../../../shared/lib/logger';

const TelemetrySchema = z.object({
  name: z.enum(['LCP', 'CLS', 'INP', 'FCP', 'TTFB']),
  value: z.number().min(0).max(120_000),
  rating: z.enum(['good', 'needs-improvement', 'poor']),
  path: z.string().max(120).optional(),
});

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

  const parsed = TelemetrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ accepted: false }, { status: 400 });
  }

  logInfo('rum.metric', {
    requestId,
    name: parsed.data.name,
    value: parsed.data.value,
    rating: parsed.data.rating,
    path: parsed.data.path || '/',
  });

  return NextResponse.json({ accepted: true, metric: parsed.data.name });
}
