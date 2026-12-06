/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarClock, CreditCard, RefreshCcw, ShieldCheck } from 'lucide-react';
import { getPublicLicensingDisplay } from '../../shared/lib/ip-protection';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy — Maison Valmont',
  description:
    'Refundable vs non-refundable suite rate plans, table reservation cancellation windows, Stripe refund webhook reconciliation, and digital license transfer terms.',
};

export default function RefundPolicyPage() {
  const licensingInfo = getPublicLicensingDisplay();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <header className="border-b border-stone-200 dark:border-stone-800 pb-6 space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-stone-500">
          Billing &amp; Cancellations · {licensingInfo.productName}
        </p>
        <h1 className="font-display text-4xl font-semibold">
          Refund &amp; Cancellation Policy
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 max-w-3xl">
          Clear cancellation rules for suite reservations, dining orders, gift vouchers, and commercial software license acquisitions.
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <CalendarClock className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Suite Rate Plans &amp; Dining Reservations</h2>
          </div>
          <ul className="list-disc pl-4 space-y-2 text-stone-600 dark:text-stone-400 leading-relaxed">
            <li><strong>Flexible / Refundable Rate Plans:</strong> Room reservations marked <code className="font-mono">refundable: true</code> may be cancelled at least 48 hours prior to scheduled check-in for full release of manual Stripe authorization holds or full deposit refund.</li>
            <li><strong>Advance Purchase (Non-Refundable) Plans:</strong> Promotional plans marked <code className="font-mono">refundable: false</code> carry discounted multipliers and are non-refundable after confirmation, except as required by mandatory consumer law.</li>
            <li><strong>Table Reservations:</strong> Standard dining table bookings may be cancelled or modified anytime up to 4 hours before the reserved seating slot.</li>
          </ul>
        </div>

        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <RefreshCcw className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Dining Orders, Vouchers &amp; Stripe Reconciliation</h2>
          </div>
          <ul className="list-disc pl-4 space-y-2 text-stone-600 dark:text-stone-400 leading-relaxed">
            <li><strong>In-Kitchen Orders:</strong> Delivery, pickup, and room-service orders may be cancelled prior to kitchen preparation (<code className="font-mono">status: received</code>).</li>
            <li><strong>Automated Webhook Tracking:</strong> Refunds processed in Stripe trigger signed <code className="font-mono">charge.refunded</code> webhook verification at <code className="font-mono">/api/payments/webhook</code> with idempotent audit recording.</li>
            <li><strong>Settlement Window:</strong> Approved card refunds return to the original payment method within 5–10 business days depending on the issuing bank.</li>
          </ul>
        </div>
      </section>

      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3 text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
        <div className="flex items-center gap-2 font-semibold text-base text-stone-900 dark:text-stone-100">
          <CreditCard className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
          <h2>Commercial Software Asset &amp; License Acquisitions</h2>
        </div>
        <p>
          Full source-code and intellectual-property transfers arranged through verified escrow (Escrow.com, Acquire.com Escrow, or Flippa Escrow) follow the inspection window specified in the executed Asset Purchase Agreement. Once full repository access and SHA-256 release manifests have been delivered and accepted past the escrow inspection period, software asset sales are final.
        </p>
        <div className="flex items-center gap-2 pt-2 text-xs font-medium text-stone-800 dark:text-stone-200">
          <ShieldCheck className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
          <span>Need help with a reservation refund or billing question? Reach our team via Support.</span>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap gap-2">
          <Link href="/account" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800">
            View My Reservations &amp; Orders
          </Link>
          <Link href="/terms" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800">
            Terms of Service
          </Link>
        </div>
        <Link href="/support" className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 font-medium hover:opacity-90">
          Open Refund Support Ticket
        </Link>
      </section>
    </div>
  );
}
