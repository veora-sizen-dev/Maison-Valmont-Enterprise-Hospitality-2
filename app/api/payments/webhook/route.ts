/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { checkServerRateLimit, getClientIp } from '../../../../shared/firebase/admin-auth';
import { parseStripeWebhookEventSummary } from '../../../../shared/api/payments/payments';
import { logError, logInfo, logWarn } from '../../../../shared/lib/logger';

const MAX_WEBHOOK_BYTES = 256 * 1024;
const processedWebhookIds = new Map<string, { type: string; processedAt: string }>();

export async function POST(req: NextRequest) {
  const requestId = req.headers.get('x-request-id') || undefined;
  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`stripe-webhook:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    logWarn('stripe.webhook.rate_limited', { requestId, retryAfterSec: rl.retryAfterSec });
    return NextResponse.json(
      { error: 'Webhook rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const contentLength = Number(req.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_WEBHOOK_BYTES) {
    logWarn('stripe.webhook.payload_too_large', { requestId, contentLength });
    return NextResponse.json({ error: 'Webhook payload exceeds size limit' }, { status: 413 });
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!stripeSecret || !webhookSecret) {
    logWarn('stripe.webhook.unconfigured', { requestId });
    return NextResponse.json(
      { error: 'Stripe webhook secrets are not configured on this server.' },
      { status: 503 }
    );
  }

  const signature = req.headers.get('stripe-signature');
  if (!signature) {
    logWarn('stripe.webhook.missing_signature', { requestId });
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  const rawBody = await req.text();
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_WEBHOOK_BYTES) {
    logWarn('stripe.webhook.payload_too_large', { requestId, bytes: Buffer.byteLength(rawBody, 'utf8') });
    return NextResponse.json({ error: 'Webhook payload exceeds size limit' }, { status: 413 });
  }

  const stripe = new Stripe(stripeSecret);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid Stripe webhook signature';
    logError('stripe.webhook.invalid_signature', { requestId, error: message });
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const existing = processedWebhookIds.get(event.id);
  if (existing) {
    logInfo('stripe.webhook.duplicate', { requestId, eventId: event.id, type: event.type });
    return NextResponse.json({
      received: true,
      duplicate: true,
      eventId: event.id,
      processedAt: existing.processedAt,
    });
  }

  const processedAt = new Date().toISOString();
  processedWebhookIds.set(event.id, { type: event.type, processedAt });
  if (processedWebhookIds.size > 2000) {
    const first = processedWebhookIds.keys().next().value;
    if (first) processedWebhookIds.delete(first);
  }

  const summary = parseStripeWebhookEventSummary(event);

  logInfo('stripe.webhook.processed', {
    requestId,
    eventId: event.id,
    type: event.type,
    paymentIntentId: summary.paymentIntentId,
    domain: summary.domain,
    action: summary.handledAction,
  });

  return NextResponse.json({
    received: true,
    eventId: event.id,
    type: event.type,
    paymentIntentId: summary.paymentIntentId,
    domain: summary.domain,
    action: summary.handledAction,
    processedAt,
  });
}
