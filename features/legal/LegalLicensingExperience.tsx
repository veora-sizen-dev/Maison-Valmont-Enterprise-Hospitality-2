'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, FileText, Lock, Mail, Scale, ShieldCheck } from 'lucide-react';
import { getPublicLicensingDisplay } from '../../shared/lib/licensing-public';

const licensingInfo = getPublicLicensingDisplay();

interface ReadinessSnapshot {
  ready?: boolean;
  checks?: {
    firestore?: string;
    license?: string;
    stripe?: string;
    resend?: string;
  };
  fingerprint?: string;
  timestamp?: string;
}

const THIRD_PARTY_ATTRIBUTIONS = [
  { name: 'Next.js (^15.4.9 / 15.5.x) & React (^19.2.1 / 19.3.x)', license: 'MIT License', scope: 'Web framework & UI runtime' },
  { name: 'Firebase JS SDK & Firebase Admin SDK', license: 'Apache-2.0', scope: 'Authentication & Firestore integration' },
  { name: 'Tailwind CSS (4.1.11) & Lucide React', license: 'MIT / ISC', scope: 'Design system styling & iconography' },
  { name: 'Motion (^12.23.24), Zod (4.6.7), Stripe SDK (23.2.0)', license: 'MIT', scope: 'Transitions, schema validation & payment gateway SDK' },
  { name: 'Cormorant Garamond, Plus Jakarta Sans & JetBrains Mono', license: 'SIL Open Font License 1.1', scope: 'Editorial, UI & tabular monospace typography' },
];

export function LegalLicensingExperience() {
  const [readyInfo, setReadyInfo] = useState<ReadinessSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/ready?telemetry=1')
      .then((res) => res.json() as Promise<ReadinessSnapshot>)
      .then((data) => {
        if (active) setReadyInfo(data);
      })
      .catch(() => {
        if (active) setReadyInfo(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-6 space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-stone-500">
          Commercial Product · Proprietary Intellectual Property
        </p>
        <h1 className="font-display text-4xl font-semibold">
          Commercial Licensing, Copyright &amp; Security Governance
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 max-w-3xl">
          <strong>{licensingInfo.productName}</strong> is proprietary commercial hospitality software owned exclusively by{' '}
          <strong>{licensingInfo.owner}</strong>. Review ownership terms, prohibited acts, third-party attributions, and runtime verification status below.
        </p>
      </div>

      {/* Ownership & Runtime Verification Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Scale className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Proprietary Rights &amp; Commercial Product Notice</h2>
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-stone-100 dark:border-stone-800 pt-4">
            <div>
              <dt className="text-stone-500">Product Name</dt>
              <dd className="font-semibold font-mono">{licensingInfo.productName}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Copyright Owner</dt>
              <dd className="font-semibold font-mono">{licensingInfo.owner}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Copyright Year</dt>
              <dd className="font-mono">{licensingInfo.copyrightYear}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Governing Jurisdiction</dt>
              <dd className="font-mono">{licensingInfo.jurisdiction}</dd>
            </div>
            <div>
              <dt className="text-stone-500">License Classification</dt>
              <dd className="font-mono">{licensingInfo.licenseReference}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Legal &amp; Licensing Contact</dt>
              <dd className="font-mono">{licensingInfo.contactEmail}</dd>
            </div>
          </dl>
          <p className="text-stone-600 dark:text-stone-400 leading-relaxed pt-2 border-t border-stone-100 dark:border-stone-800">
            This codebase, including its modular Next.js App Router architecture, Firestore security rules, TypeScript contracts, visual design tokens, and generated bespoke media assets, is licensed strictly for authorized commercial deployments. No personal website rights or public-domain dedication are granted.
          </p>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Build Fingerprint &amp; License Telemetry</h2>
          </div>
          {loading ? (
            <div className="h-28 rounded-lg bg-stone-100 dark:bg-stone-800 animate-pulse" />
          ) : readyInfo ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between py-1.5 border-b border-stone-100 dark:border-stone-800">
                <span className="text-stone-500">Build Fingerprint (SHA-256)</span>
                <code className="font-mono font-semibold">{readyInfo.fingerprint || 'Unavailable'}</code>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-stone-100 dark:border-stone-800">
                <span className="text-stone-500">License Gate Mode</span>
                <span className="inline-flex items-center gap-1 font-mono">
                  {readyInfo.checks?.license === 'invalid' ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  )}
                  {readyInfo.checks?.license || 'unverified'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-stone-100 dark:border-stone-800">
                <span className="text-stone-500">Firestore Backend</span>
                <span className="font-mono">{readyInfo.checks?.firestore || 'unknown'}</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-stone-500">Stripe Payment Engine</span>
                <span className="font-mono">{readyInfo.checks?.stripe || 'unconfigured'}</span>
              </div>
            </div>
          ) : (
            <p className="text-stone-500">Runtime telemetry endpoint could not be reached.</p>
          )}
        </div>
      </section>

      {/* Permitted & Prohibited Uses */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <FileText className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2>Permitted Commercial Use</h2>
          </div>
          <ul className="space-y-2 text-stone-600 dark:text-stone-400 list-disc ps-4 leading-relaxed">
            <li>Deploy authorized single-tenant or multi-branch hospitality production instances under an active commercial license agreement with {licensingInfo.owner}.</li>
            <li>Configure brand tokens, catalog pricing, operational workflows, and environment secrets for licensed venues.</li>
            <li>Maintain archival disaster-recovery backups strictly under licensee control with intact copyright notices.</li>
          </ul>
        </div>

        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Lock className="w-4 h-4 text-red-700 dark:text-red-400" aria-hidden="true" />
            <h2>Strictly Prohibited Acts</h2>
          </div>
          <ul className="space-y-2 text-stone-600 dark:text-stone-400 list-disc ps-4 leading-relaxed">
            <li>Reselling, sublicensing, redistributing, leasing, or publishing the source repository on template marketplaces or public git mirrors.</li>
            <li>Reverse engineering compiled license verifiers, bypassing Stripe/Firestore security boundaries, or stripping copyright notices and build fingerprints.</li>
            <li>White-label SaaS repackaging for third parties outside your licensed corporate entity without a written OEM addendum.</li>
          </ul>
        </div>
      </section>

      {/* Third-Party Attributions */}
      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4 text-xs">
        <h2 className="font-display text-2xl font-semibold">Third-Party Component Attributions (NOTICE Summary)</h2>
        <p className="text-stone-600 dark:text-stone-400">
          Direct runtime dependencies and open-source fonts use permissive commercial-compatible licenses (MIT, Apache-2.0, ISC, BSD, or SIL OFL-1.1). Transitive disclosures (including optional <code className="font-mono">@img/sharp-libvips-linux-x64</code> under <code className="font-mono">LGPL-3.0-or-later</code> and CLI dependency <code className="font-mono">valid-url</code>) are documented in <code className="font-mono">legal/THIRD_PARTY_NOTICES.md</code> and <code className="font-mono">ip-evidence/IP_INVENTORY.md</code>.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-start border-t border-stone-200 dark:border-stone-800">
            <thead className="text-stone-500 border-b border-stone-200 dark:border-stone-800">
              <tr>
                <th className="py-2.5 pe-4 font-medium">Component / Font</th>
                <th className="py-2.5 px-4 font-medium">License</th>
                <th className="py-2.5 ps-4 font-medium">Role in Platform</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {THIRD_PARTY_ATTRIBUTIONS.map((item) => (
                <tr key={item.name}>
                  <td className="py-2.5 pe-4 font-medium">{item.name}</td>
                  <td className="py-2.5 px-4 font-mono">{item.license}</td>
                  <td className="py-2.5 ps-4 text-stone-600 dark:text-stone-400">{item.scope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Security & Abuse Channel */}
      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Mail className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <span>Security Vulnerability Disclosure, Piracy &amp; Abuse Reporting</span>
          </div>
          <p className="text-stone-600 dark:text-stone-400">
            Report suspected security vulnerabilities, unauthorized distribution, or DMCA copyright claims directly to{' '}
            <strong className="font-mono">{licensingInfo.contactEmail}</strong> per <code className="font-mono">security/SECURITY_POLICY.md</code> and <code className="font-mono">ABUSE_REPORTING.md</code>.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link href="/about" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800">
            About &amp; Provenance
          </Link>
          <Link href="/account" className="rounded-lg bg-[var(--mv-accent)] text-white px-3.5 py-2 font-medium hover:opacity-90">
            Guest Privacy &amp; GDPR
          </Link>
        </div>
      </section>
    </div>
  );
}
