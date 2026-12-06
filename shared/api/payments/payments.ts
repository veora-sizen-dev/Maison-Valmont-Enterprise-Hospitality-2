/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
export type PaymentProviderId =
  | 'stripe'
  | 'paypal'
  | 'apple_pay'
  | 'google_pay'
  | 'adyen_regional';

export interface PaymentProviderMeta {
  id: PaymentProviderId;
  name: string;
  supportsPreAuth: boolean;
  supports3DS: boolean;
  supportsSplitBill: boolean;
  supportedCurrencies: string[];
}

export const PAYMENT_PROVIDERS: PaymentProviderMeta[] = [
  {
    id: 'stripe',
    name: 'Stripe Hosted Elements',
    supportsPreAuth: true,
    supports3DS: true,
    supportsSplitBill: true,
    supportedCurrencies: ['USD', 'EUR', 'GBP', 'CHF', 'AED'],
  },
  {
    id: 'paypal',
    name: 'PayPal Commerce',
    supportsPreAuth: true,
    supports3DS: true,
    supportsSplitBill: false,
    supportedCurrencies: ['USD', 'EUR', 'GBP'],
  },
  {
    id: 'apple_pay',
    name: 'Apple Pay Express',
    supportsPreAuth: true,
    supports3DS: true,
    supportsSplitBill: false,
    supportedCurrencies: ['USD', 'EUR', 'GBP', 'CHF', 'AED'],
  },
  {
    id: 'google_pay',
    name: 'Google Pay Tokenized',
    supportsPreAuth: true,
    supports3DS: true,
    supportsSplitBill: false,
    supportedCurrencies: ['USD', 'EUR', 'GBP', 'CHF', 'AED'],
  },
  {
    id: 'adyen_regional',
    name: 'Adyen / Regional SEPA & Mada',
    supportsPreAuth: true,
    supports3DS: true,
    supportsSplitBill: true,
    supportedCurrencies: ['EUR', 'CHF', 'AED', 'GBP'],
  },
];

export interface PaymentBreakdown {
  subtotalCents: number;
  discountCents: number;
  vatCents: number;
  serviceChargeCents: number;
  tipCents: number;
  totalCents: number;
  perGuestCents: number;
}

export function calculateOrderTotals(params: {
  subtotalCents: number;
  discountCents?: number;
  vatRatePercent?: number;
  serviceChargePercent?: number;
  tipCents?: number;
  splitWays?: number;
}): PaymentBreakdown {
  const subtotal = Math.max(0, Math.round(params.subtotalCents));
  const discount = Math.min(subtotal, Math.max(0, Math.round(params.discountCents ?? 0)));
  const net = subtotal - discount;
  const vatRate = params.vatRatePercent ?? 10;
  const serviceRate = params.serviceChargePercent ?? 0;
  const vatCents = Math.round((net * vatRate) / 100);
  const serviceChargeCents = Math.round((net * serviceRate) / 100);
  const tipCents = Math.max(0, Math.round(params.tipCents ?? 0));
  const totalCents = net + vatCents + serviceChargeCents + tipCents;
  const ways = Math.max(1, Math.round(params.splitWays ?? 1));
  const perGuestCents = Math.ceil(totalCents / ways);

  return {
    subtotalCents: subtotal,
    discountCents: discount,
    vatCents,
    serviceChargeCents,
    tipCents,
    totalCents,
    perGuestCents,
  };
}

export interface StripeWebhookSummary {
  handledAction: string;
  paymentIntentId: string | null;
  domain: string | null;
}

export function parseStripeWebhookEventSummary(event: {
  type: string;
  data?: { object?: unknown };
}): StripeWebhookSummary {
  const obj = (event.data?.object ?? null) as Record<string, unknown> | null;
  if (!obj) {
    return { handledAction: 'unsubscribed_event', paymentIntentId: null, domain: null };
  }

  if (
    event.type === 'payment_intent.succeeded' ||
    event.type === 'payment_intent.payment_failed'
  ) {
    const metadata = (obj.metadata ?? null) as Record<string, unknown> | null;
    return {
      handledAction: `verified:${event.type}`,
      paymentIntentId: typeof obj.id === 'string' ? obj.id : null,
      domain: typeof metadata?.domain === 'string' ? metadata.domain : null,
    };
  }

  if (event.type === 'charge.refunded') {
    const piRaw = obj.payment_intent;
    const paymentIntentId =
      typeof piRaw === 'string'
        ? piRaw
        : piRaw && typeof piRaw === 'object' && typeof (piRaw as { id?: unknown }).id === 'string'
          ? ((piRaw as { id: string }).id)
          : null;
    const metadata = (obj.metadata ?? null) as Record<string, unknown> | null;
    return {
      handledAction: 'verified:charge.refunded',
      paymentIntentId,
      domain: typeof metadata?.domain === 'string' ? metadata.domain : null,
    };
  }

  return { handledAction: 'unsubscribed_event', paymentIntentId: null, domain: null };
}
