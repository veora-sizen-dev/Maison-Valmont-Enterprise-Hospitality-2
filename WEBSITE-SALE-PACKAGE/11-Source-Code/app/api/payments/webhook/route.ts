/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { logError, logInfo, logWarn } from '../../../../shared/lib/logger';

const processedWebhookIds = new Map<string, { type: string; processedAt: string }>();

export async function POST(req: NextRequest) {
  const requestId = req.headers.get('x-request-id') || undefined;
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

  let handledAction = 'unsubscribed_event';
  let paymentIntentId: string | null = null;
  let domain: string | null = null;

  if (
    event.type === 'payment_intent.succeeded' ||
    event.type === 'payment_intent.payment_failed'
  ) {
    const intent = event.data.object as Stripe.PaymentIntent;
    paymentIntentId = intent.id;
    domain = intent.metadata?.domain || null;
    handledAction = `verified:${event.type}`;
  } else if (event.type === 'charge.refunded') {
    const charge = event.data.object as Stripe.Charge;
    paymentIntentId =
      typeof charge.payment_intent === 'string'
        ? charge.payment_intent
        : charge.payment_intent?.id ?? null;
    handledAction = 'verified:charge.refunded';
  }

  logInfo('stripe.webhook.processed', {
    requestId,
    eventId: event.id,
    type: event.type,
    paymentIntentId,
    domain,
    action: handledAction,
  });

  return NextResponse.json({
    received: true,
    eventId: event.id,
    type: event.type,
    paymentIntentId,
    domain,
    action: handledAction,
    processedAt,
  });
}
