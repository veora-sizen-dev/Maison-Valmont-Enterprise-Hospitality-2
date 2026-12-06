/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp, verifyBearerToken } from '../../../shared/firebase/admin-auth';
import {
  FIRESTORE_SERVER_TIMESTAMP,
  firestoreCreateDoc,
} from '../../../shared/firebase/firestore-rest';
import { sanitizePlainText } from '../../../shared/api/security/security';
import { escapeHtml, sendTransactionalEmail } from '../../../shared/lib/email';
import { calculateBundleQuoteTotals, generateRecordId } from '../../../shared/lib/hospitality-math';
import { verifyTrustedOrigin } from '../../../shared/lib/request-security';

const InquiryPayloadSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('concierge_request'),
    branchId: z.string().min(1).max(64),
    serviceType: z.string().min(1).max(120),
    guestName: z.string().min(1).max(120),
    guestEmail: z.string().email().max(180),
    preferredDate: z.string().min(4).max(20),
    details: z.string().max(1500).optional(),
  }),
  z.object({
    kind: z.literal('concierge_chat'),
    branchId: z.string().min(1).max(64),
    message: z.string().min(1).max(1500),
  }),
  z.object({
    kind: z.literal('contact_inquiry'),
    branchId: z.string().min(1).max(64),
    subject: z.string().min(1).max(140),
    name: z.string().min(1).max(120),
    email: z.string().email().max(180),
    message: z.string().min(1).max(2000),
  }),
  z.object({
    kind: z.literal('newsletter'),
    branchId: z.string().max(64).optional(),
    email: z.string().email().max(180),
  }),
  z.object({
    kind: z.literal('job_application'),
    roleTitle: z.string().min(1).max(160),
    applicantName: z.string().min(1).max(120),
    applicantEmail: z.string().email().max(180).optional(),
  }),
  z.object({
    kind: z.literal('gift_voucher'),
    amountCents: z.number().int().min(1000).max(1_000_000),
    currency: z.enum(['USD', 'EUR', 'GBP', 'CHF', 'AED']).default('USD'),
    recipientName: z.string().min(1).max(120),
    message: z.string().max(400).optional(),
    style: z.enum(['emerald', 'obsidian', 'travertine']).default('emerald'),
  }),
  z.object({
    kind: z.literal('bundle_quote'),
    items: z.array(z.string().min(1).max(120)).min(1).max(10),
    discountPercent: z.number().int().min(0).max(50).optional(),
    totalCents: z.number().int().min(0).max(10_000_000).optional(),
  }),
  z.object({
    kind: z.literal('event_rsvp'),
    eventId: z.string().min(1).max(128),
    eventTitle: z.string().min(1).max(200),
    branchId: z.string().min(1).max(64),
    seats: z.number().int().min(1).max(20),
    guestEmail: z.string().email().max(180),
  }),
  z.object({
    kind: z.literal('guest_reservation'),
    branchId: z.string().min(1).max(64),
    guestName: z.string().min(1).max(120),
    guestEmail: z.string().email().max(180),
    guestPhone: z.string().min(5).max(32),
    partySize: z.number().int().min(1).max(20),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeSlot: z.string().min(4).max(10),
    seatingArea: z.enum(['Main Dining', 'Courtyard Terrace', 'Chef Counter', 'Private Salon']),
    occasion: z.string().max(160).optional(),
  }),
]);

export async function POST(req: NextRequest) {
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`inquiries:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = InquiryPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid submission fields', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const identity = await verifyBearerToken(req);
  const data = parsed.data;
  const now = new Date();
  const nowIso = now.toISOString();

  // Persistent database records require verified sign-in so Firestore rules enforce ownership.
  if (!identity || !identity.emailVerified) {
    return NextResponse.json(
      {
        error:
          'Verified guest authentication required to persist inquiries, reservations, vouchers, or messages.',
        code: 'AUTH_REQUIRED',
      },
      { status: 401 }
    );
  }

  try {
    if (data.kind === 'concierge_chat') {
      const id = generateRecordId('MSG');
      const cleanMsg = sanitizePlainText(data.message);
      await firestoreCreateDoc(
        'concierge_threads',
        id,
        {
          id,
          ownerUid: identity.uid,
          branchId: data.branchId,
          sender: 'guest',
          text: cleanMsg,
          createdAt: FIRESTORE_SERVER_TIMESTAMP,
        },
        identity.token
      );
      return NextResponse.json({
        id,
        status: 'saved',
        sanitizedMessage: cleanMsg,
        createdAt: nowIso,
        uid: identity.uid,
      });
    }

    if (data.kind === 'gift_voucher') {
      const id = generateRecordId('VCH');
      const voucherCode = `MV-GIFT-${id.slice(-6)}`;
      const cleanRecipient = sanitizePlainText(data.recipientName);
      await firestoreCreateDoc(
        'gift_vouchers',
        id,
        {
          id,
          ownerUid: identity.uid,
          code: voucherCode,
          amountCents: data.amountCents,
          currency: data.currency,
          recipientName: cleanRecipient,
          message: sanitizePlainText(data.message || ''),
          style: data.style,
          status: 'issued',
          createdAt: FIRESTORE_SERVER_TIMESTAMP,
        },
        identity.token
      );
      return NextResponse.json({
        id,
        code: voucherCode,
        status: 'issued',
        recipientName: cleanRecipient,
        amountCents: data.amountCents,
        currency: data.currency,
        style: data.style,
        createdAt: nowIso,
        uid: identity.uid,
      });
    }

    if (data.kind === 'guest_reservation') {
      const id = generateRecordId('RES');
      await firestoreCreateDoc(
        'table_reservations',
        id,
        {
          id,
          ownerUid: identity.uid,
          tenantId: 'valmont-group',
          branchId: data.branchId,
          guestName: sanitizePlainText(data.guestName),
          guestEmail: data.guestEmail.trim(),
          guestPhone: data.guestPhone.trim(),
          partySize: data.partySize,
          date: data.date,
          timeSlot: data.timeSlot,
          seatingArea: data.seatingArea,
          occasion: sanitizePlainText(data.occasion || ''),
          reminderOptIn: true,
          status: 'confirmed',
          createdAt: FIRESTORE_SERVER_TIMESTAMP,
        },
        identity.token
      );

      const emailRes = await sendTransactionalEmail({
        to: data.guestEmail.trim(),
        subject: `Table Reservation Confirmed (${id})`,
        text: `Reservation ${id} confirmed for ${data.partySize} guest(s) on ${data.date} at ${data.timeSlot} (${data.seatingArea}).`,
        html: `<p>Reservation <strong>${escapeHtml(id)}</strong> confirmed for ${data.partySize} guest(s) on ${escapeHtml(data.date)} at ${escapeHtml(data.timeSlot)} (${escapeHtml(data.seatingArea)}).</p>`,
      });

      return NextResponse.json({
        id,
        confirmationCode: id,
        status: 'confirmed',
        emailStatus: emailRes.status,
        guestName: sanitizePlainText(data.guestName),
        date: data.date,
        timeSlot: data.timeSlot,
        seatingArea: data.seatingArea,
        createdAt: nowIso,
        uid: identity.uid,
      });
    }

    if (data.kind === 'contact_inquiry') {
      const id = generateRecordId('INQ');
      await firestoreCreateDoc(
        'contact_inquiries',
        id,
        {
          id,
          ownerUid: identity.uid,
          branchId: data.branchId,
          subject: sanitizePlainText(data.subject),
          name: sanitizePlainText(data.name),
          email: data.email.trim(),
          message: sanitizePlainText(data.message),
          status: 'new',
          createdAt: FIRESTORE_SERVER_TIMESTAMP,
        },
        identity.token
      );

      const emailRes = await sendTransactionalEmail({
        to: data.email.trim(),
        subject: `Inquiry Received (${id}): ${sanitizePlainText(data.subject)}`,
        text: `Thank you ${sanitizePlainText(data.name)}. Reference ${id} has been saved.`,
        html: `<p>Thank you ${escapeHtml(sanitizePlainText(data.name))}. Reference <strong>${escapeHtml(id)}</strong> has been saved.</p>`,
      });

      return NextResponse.json({
        id,
        kind: data.kind,
        status: 'saved',
        emailStatus: emailRes.status,
        createdAt: nowIso,
        uid: identity.uid,
      });
    }

    if (data.kind === 'bundle_quote') {
      const breakdown = calculateBundleQuoteTotals(data.items);
      if (breakdown.items.length === 0) {
        return NextResponse.json(
          { error: 'Select at least one valid house experience for a bundle quote.' },
          { status: 400 }
        );
      }
      const id = generateRecordId('BND');
      await firestoreCreateDoc(
        'bundle_quotes',
        id,
        {
          id,
          ownerUid: identity.uid,
          items: breakdown.items,
          discountPercent: breakdown.discountPercent,
          totalCents: breakdown.totalCents,
          status: 'saved',
          createdAt: FIRESTORE_SERVER_TIMESTAMP,
        },
        identity.token
      );
      return NextResponse.json({
        id,
        kind: data.kind,
        items: breakdown.items,
        subtotalCents: breakdown.subtotalCents,
        discountPercent: breakdown.discountPercent,
        totalCents: breakdown.totalCents,
        status: 'saved',
        createdAt: nowIso,
        uid: identity.uid,
      });
    }

    const id = generateRecordId('INQ');
    let targetCollection = '';
    let basePayload: Record<string, unknown> = {
      id,
      ownerUid: identity.uid,
      createdAt: FIRESTORE_SERVER_TIMESTAMP,
    };

    if (data.kind === 'concierge_request') {
      targetCollection = 'concierge_requests';
      basePayload = {
        ...basePayload,
        branchId: data.branchId,
        serviceType: sanitizePlainText(data.serviceType),
        guestName: sanitizePlainText(data.guestName),
        guestEmail: data.guestEmail.trim(),
        preferredDate: data.preferredDate.trim(),
        ...(data.details ? { details: sanitizePlainText(data.details) } : {}),
        status: 'pending',
      };
    } else if (data.kind === 'newsletter') {
      targetCollection = 'newsletter_subscribers';
      basePayload = {
        ...basePayload,
        email: data.email.trim(),
        ...(data.branchId ? { branchId: data.branchId } : {}),
      };
    } else if (data.kind === 'job_application') {
      targetCollection = 'job_applications';
      basePayload = {
        ...basePayload,
        roleTitle: sanitizePlainText(data.roleTitle),
        applicantName: sanitizePlainText(data.applicantName),
        ...(data.applicantEmail ? { applicantEmail: data.applicantEmail.trim() } : {}),
        status: 'submitted',
      };
    } else if (data.kind === 'event_rsvp') {
      targetCollection = 'event_rsvps';
      basePayload = {
        ...basePayload,
        eventId: data.eventId.trim(),
        eventTitle: sanitizePlainText(data.eventTitle),
        branchId: data.branchId,
        seats: data.seats,
        guestEmail: data.guestEmail.trim(),
        status: 'confirmed',
      };
    } else {
      return NextResponse.json({ error: 'Unsupported inquiry kind' }, { status: 400 });
    }

    await firestoreCreateDoc(targetCollection, id, basePayload, identity.token);

    return NextResponse.json({
      id,
      kind: data.kind,
      status: 'saved',
      createdAt: nowIso,
      uid: identity.uid,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to persist submission' },
      { status: 502 }
    );
  }
}
