/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Database, Download, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { getPublicLicensingDisplay } from '../../shared/lib/ip-protection';

export const metadata: Metadata = {
  title: 'Privacy Policy & GDPR Governance — Maison Valmont',
  description:
    'Guest privacy protections, Firebase Authentication verification, user-owned Firestore data isolation, cookie storage controls, and GDPR export/erasure workflows.',
};

export default function PrivacyPage() {
  const licensingInfo = getPublicLicensingDisplay();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <header className="border-b border-stone-200 dark:border-stone-800 pb-6 space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-stone-500">
          Privacy &amp; Data Protection · Effective {licensingInfo.copyrightYear}
        </p>
        <h1 className="font-display text-4xl font-semibold">
          Privacy Policy &amp; GDPR Data Governance
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 max-w-3xl">
          This notice explains how deployments of <strong>{licensingInfo.productName}</strong> operated by{' '}
          <strong>{licensingInfo.owner}</strong> handle guest identity, dining and suite reservation records, payment metadata, and user-initiated GDPR export or erasure requests.
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Lock className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Verified Ownership Isolation</h2>
          </div>
          <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
            Customer orders, room bookings, table reservations, concierge messages, and support inquiries require verified Firebase Authentication (<code className="font-mono">email_verified == true</code>) and are bound strictly to <code className="font-mono">ownerUid == request.auth.uid</code> in Firestore security rules.
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Download className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Portable GDPR Export</h2>
          </div>
          <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
            Verified guests can retrieve a machine-readable JSON archive of their profile, reservations, orders, and consent preferences anytime through <code className="font-mono">/account</code> via <code className="font-mono">GET /api/gdpr</code>.
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Trash2 className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Account Erasure Workflow</h2>
          </div>
          <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
            Authenticated account holders may trigger deletion of owned mutable records via <code className="font-mono">DELETE /api/gdpr</code>, subject only to statutory hospitality invoicing retention obligations enforced at the database layer.
          </p>
        </div>
      </section>

      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
            1. Categories of Personal Data Processed
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-stone-600 dark:text-stone-400">
            <li><strong>Account Identity:</strong> Email address, display name, Firebase UID, email verification status, and optional multi-factor enrollment status.</li>
            <li><strong>Hospitality Transactions:</strong> Table reservation time slots, suite stay check-in/out dates, dining line items, dietary notes, loyalty tier, and Stripe PaymentIntent references (card numbers are never stored by this application).</li>
            <li><strong>Essential Browser Storage &amp; RUM Telemetry:</strong> Functional booking cart state, language/currency selection, cookie consent acknowledgement, and anonymized Core Web Vitals (<code className="font-mono">LCP</code>, <code className="font-mono">CLS</code>) emitted without personal identifiers.</li>
          </ul>
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
            2. Cookie &amp; Local Storage Controls
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400">
            Essential session storage keeps your active reservation bag, selected branch, and locale preference consistent across pages. Optional analytics and personalization preferences can be reviewed and updated inside the Guest Account Portal at any time.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
            3. Subprocessors &amp; Security Controls
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3.5 space-y-1">
              <p className="font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[var(--mv-accent)]" aria-hidden="true" />
                Google Firebase (Auth &amp; Firestore)
              </p>
              <p className="text-stone-500 dark:text-stone-400">
                Manages verified identity tokens and encrypted document persistence governed by strict zero-trust security rules.
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3.5 space-y-1">
              <p className="font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--mv-accent)]" aria-hidden="true" />
                Stripe &amp; Resend (Optional Configured Gateways)
              </p>
              <p className="text-stone-500 dark:text-stone-400">
                Processes PCI-DSS tokenized payments with signed HMAC webhook reconciliation and sends transactional confirmations when configured.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div className="space-y-1">
          <p className="font-semibold text-sm">Privacy Inquiries &amp; Data Protection Contact</p>
          <p className="text-stone-600 dark:text-stone-400">
            Submit GDPR requests directly via your account portal or email{' '}
            <strong className="font-mono">{licensingInfo.contactEmail}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link href="/account#privacy" className="rounded-lg bg-[var(--mv-accent)] text-white px-3.5 py-2 font-medium hover:opacity-90">
            Manage Privacy &amp; GDPR Data
          </Link>
          <Link href="/support" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800">
            Contact Support
          </Link>
        </div>
      </section>
    </div>
  );
}
