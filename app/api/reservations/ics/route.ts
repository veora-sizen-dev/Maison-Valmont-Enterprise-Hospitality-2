/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp } from '../../../../shared/firebase/admin-auth';
import { buildReservationIcs } from '../../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const IcsSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .default('MV-EVENT'),
  title: z.string().trim().min(1).max(160).default('Maison Valmont Reservation'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z
    .string()
    .trim()
    .regex(/^\d{1,2}:?\d{2}$/)
    .default('19:30'),
  location: z.string().trim().max(200).default('24 Rue Saint-Honoré, Paris'),
  description: z.string().trim().max(600).default('Confirmed hospitality reservation at Maison Valmont.'),
});

function buildIcsResponse(data: z.infer<typeof IcsSchema>) {
  const ics = buildReservationIcs(data);
  return new NextResponse(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${data.id}.ics"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}

export async function POST(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const rl = checkServerRateLimit(`ics-post:${getClientIp(req)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const parsed = IcsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid ICS request' }, { status: 400 });
  }

  return buildIcsResponse(parsed.data);
}

export async function GET(req: NextRequest) {
  const rl = checkServerRateLimit(`ics-get:${getClientIp(req)}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const sp = req.nextUrl.searchParams;
  const parsed = IcsSchema.safeParse({
    id: sp.get('id') || 'MV-EVENT',
    title: sp.get('title') || 'Maison Valmont Reservation',
    date: sp.get('date') || '2026-12-15',
    timeSlot: sp.get('timeSlot') || '19:30',
    location: sp.get('location') || '24 Rue Saint-Honoré, Paris',
    description: sp.get('description') || 'Confirmed Maison Valmont experience.',
  });
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid ICS query params' }, { status: 400 });
  }

  return buildIcsResponse(parsed.data);
}
