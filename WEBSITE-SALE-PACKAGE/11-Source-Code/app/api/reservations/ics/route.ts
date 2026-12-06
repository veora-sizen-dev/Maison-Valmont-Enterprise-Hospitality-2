/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const IcsSchema = z.object({
  id: z.string().min(1).max(64).default('MV-EVENT'),
  title: z.string().min(1).max(160).default('Maison Valmont Reservation'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().max(10).default('19:30'),
  location: z.string().max(200).default('24 Rue Saint-Honoré, Paris'),
  description: z.string().max(600).default('Confirmed hospitality reservation at Maison Valmont.'),
});

function buildIcsString(params: z.infer<typeof IcsSchema>): string {
  const dateCompact = params.date.replace(/-/g, '');
  const timeCompact = params.timeSlot.replace(/[^0-9]/g, '').padEnd(4, '0').slice(0, 4);
  const start = `${dateCompact}T${timeCompact}00`;
  const endHour = String((Number(timeCompact.slice(0, 2)) + 2) % 24).padStart(2, '0');
  const end = `${dateCompact}T${endHour}${timeCompact.slice(2, 4)}00`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Maison Valmont//Hospitality Platform//EN',
    'BEGIN:VEVENT',
    `UID:${params.id}@maisonvalmont.example`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${params.title.replace(/[\r\n]/g, ' ')}`,
    `LOCATION:${params.location.replace(/[\r\n]/g, ' ')}`,
    `DESCRIPTION:${params.description.replace(/[\r\n]/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export async function POST(req: NextRequest) {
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

  const ics = buildIcsString(parsed.data);
  return new NextResponse(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${parsed.data.id}.ics"`,
    },
  });
}

export async function GET(req: NextRequest) {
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
  const ics = buildIcsString(parsed.data);
  return new NextResponse(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${parsed.data.id}.ics"`,
    },
  });
}
