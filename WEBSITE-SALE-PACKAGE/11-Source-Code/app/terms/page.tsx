/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, FileText, Scale, ShieldAlert } from 'lucide-react';
import { getPublicLicensingDisplay } from '../../shared/lib/ip-protection';

export const metadata: Metadata = {
  title: 'Terms of Service & Commercial Use — Maison Valmont',
  description:
    'Guest booking terms, proprietary software commercial license restrictions, permissible-use boundaries, and liability disclosures for Maison Valmont.',
};

export default function TermsPage() {
  const licensingInfo = getPublicLicensingDisplay();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <header className="border-b border-stone-200 dark:border-stone-800 pb-6 space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-stone-500">
          Commercial Terms &amp; Guest Conditions · Version {licensingInfo.version}
        </p>
        <h1 className="font-display text-4xl font-semibold">
          Terms of Service &amp; Commercial License Summary
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 max-w-3xl">
          Governs both hospitality reservations placed through <strong>{licensingInfo.productName}</strong> and commercial deployment rights granted by{' '}
          <strong>{licensingInfo.owner}</strong> ({licensingInfo.jurisdiction}).
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Guest Bookings &amp; Authoritative Pricing</h2>
          </div>
          <ul className="list-disc pl-4 space-y-2 text-stone-600 dark:text-stone-400 leading-relaxed">
            <li>All dining orders and suite reservations compute totals strictly server-side from verified Firestore catalog records; client-submitted price overrides are ignored.</li>
            <li>Hotel stay authorizations use manual-capture Stripe PaymentIntents where configured, subject to the selected rate plan&apos;s refundability window.</li>
            <li>Guests must provide accurate contact details and maintain verified account credentials to view or cancel bookings.</li>
          </ul>
        </div>

        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Scale className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Proprietary Software License &amp; Permissible Use</h2>
          </div>
          <ul className="list-disc pl-4 space-y-2 text-stone-600 dark:text-stone-400 leading-relaxed">
            <li>Licensed codebases (<code className="font-mono">{licensingInfo.licenseReference}</code>) are authorized solely for internal commercial hospitality operations of the licensed buyer.</li>
            <li>Redistribution, public source publication, sublicensing, or bypassing HMAC license verification (<code className="font-mono">REQUIRE_LICENSE_KEY</code>) is strictly prohibited.</li>
            <li>All deployments are subject to the ethical and permissible-use restrictions defined in <code className="font-mono">legal/permissible-use.json</code>.</li>
          </ul>
        </div>
      </section>

      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4 text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
        <div className="flex items-center gap-2 font-semibold text-base text-stone-900 dark:text-stone-100">
          <FileText className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
          <h2>Availability, Warranties &amp; Limitation of Liability</h2>
        </div>
        <p>
          Except where explicitly agreed in an executed commercial software transfer or service-level contract, the software is delivered for licensed evaluation and production configuration by the acquiring operator. Operators remain responsible for provisioning production Firebase, Stripe, and email provider credentials, replacing sample catalog photography prior to public launch, and verifying compliance with local hospitality regulations.
        </p>
        <div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex items-start gap-2.5 text-xs text-stone-700 dark:text-stone-300">
          <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Interactive demonstrations on <Link href="/demo" className="underline font-medium">/demo</Link> display static seeded sample inventory (<code className="font-mono">noindex</code>) and never constitute binding room availability or payment processing.
          </p>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2">
        <div className="flex flex-wrap gap-2">
          <Link href="/legal" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800">
            Full Legal &amp; Attribution Registry
          </Link>
          <Link href="/refund-policy" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800">
            Refund &amp; Cancellation Policy
          </Link>
          <Link href="/privacy" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800">
            Privacy Policy
          </Link>
        </div>
        <Link href="/support" className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 font-medium hover:opacity-90">
          Contact Licensing &amp; Support
        </Link>
      </section>
    </div>
  );
}
