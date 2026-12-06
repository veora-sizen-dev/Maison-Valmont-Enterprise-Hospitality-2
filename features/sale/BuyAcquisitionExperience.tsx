'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  Database,
  ExternalLink,
  FileCheck2,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getPublicLicensingDisplay } from '../../shared/lib/licensing-public';

const licensing = getPublicLicensingDisplay();

const INCLUDED_DELIVERABLES = [
  {
    title: '12 Next.js 15 App Router Pages',
    detail: 'Public showcase (/), dining (/menu), SVG floor-map (/reservations), suites & 360° viewer (/rooms), spa & halls (/services), offers & loyalty (/offers), heritage (/about), events & locator (/events, /location), guest portal (/account), operations console (/admin), and licensing (/legal).',
  },
  {
    title: '14 REST/Next.js API Route Groups',
    detail: 'Orders, reservations, bookings, menus, rooms, offers, inquiries, GDPR export/erasure (/api/gdpr), Stripe payment intents & webhooks, admin bootstrap, health, readiness, and RUM telemetry.',
  },
  {
    title: 'Enterprise Auth, 14-Role RBAC & Rules',
    detail: 'Firebase Auth (Email/Password, Verification, Reset, Google OAuth), atomic one-time tenant-owner bootstrap, and 997 lines of ESLint-validated default-deny Firestore Security Rules.',
  },
  {
    title: 'Database & API Interface Contracts',
    detail: 'PostgreSQL blueprint (contracts/database-blueprint.sql), ERD (contracts/erd.md), OpenAPI 3.x specification (contracts/openapi.yaml), GraphQL schema, and Zod runtime schemas.',
  },
  {
    title: 'Automated Verification & Compliance Tooling',
    detail: '27 passing node:test specs across hospitality math, RBAC, static Firestore rules, secret/PII scanning, CycloneDX 1.5 SBOM generation, and CI workflow (.github/workflows/ci.yml).',
  },
  {
    title: '13-Part M&A & Transfer Package',
    detail: 'Complete /WEBSITE-SALE-PACKAGE covering architecture diagrams, clean sanitized source bundle, installation & deployment guides, demo video script, valuation worksheet, and escrow transfer checklist.',
  },
];

const DEMO_ROUTES = [
  { href: '/demo', label: 'Read-Only Mock Demo (Noindex)', scope: 'Credential-free seeded showcase of menu, tables, suites & KDS queue' },
  { href: '/', label: 'Public Storefront', scope: 'Hero, quick search, multi-branch switcher, EN/FR/AR RTL' },
  { href: '/menu', label: 'Culinary Menu & Ordering', scope: 'Dietary filters, allergen badges, QR menu, cart drawer' },
  { href: '/reservations', label: 'Table Reservations', scope: 'Interactive SVG dining floor map, time slots, .ics export' },
  { href: '/rooms', label: 'Suites & Stays', scope: 'Rate-plan comparison, 360° tour & stay booking lookup' },
  { href: '/account', label: 'Guest Account & GDPR', scope: 'Firebase Auth flows, stay/order history, data export/erasure' },
  { href: '/admin', label: 'Operations Console', scope: 'Tenant-owner bootstrap, KDS, Room Rack, RBAC & Theme Studio' },
  { href: '/legal', label: 'Governance & Telemetry', scope: 'Build fingerprint, license gate mode, third-party notices' },
];

const SCREENSHOTS = [
  {
    src: '/images/demo/01-home-desktop.png',
    title: 'Editorial Split Hero & Quick Booking Bar',
    caption: 'Desktop (1440px) showcase with branch, mode, currency, and RTL locale controls.',
  },
  {
    src: '/images/demo/02-reservations-desktop.png',
    title: 'Interactive Dining Floor-Map Reservations',
    caption: 'Live zone layout paired with verified booking form and .ics calendar generation.',
  },
  {
    src: '/images/demo/03-admin-desktop.png',
    title: 'Operations Console & Owner Bootstrap Guard',
    caption: 'Secret-protected first-run tenant_owner claim before unlocking KDS & Room Rack.',
  },
  {
    src: '/images/demo/04-legal-desktop.png',
    title: 'Commercial Licensing & Build Telemetry',
    caption: 'Live /api/ready fingerprint, license mode status, and third-party BOM disclosure.',
  },
  {
    src: '/images/demo/05-menu-desktop.png',
    title: 'Culinary Menu, Allergen Filters & QR Generator',
    caption: 'Dietary tags, meal periods, printable view, and live empty-state handling.',
  },
  {
    src: '/images/demo/06-rooms-desktop.png',
    title: 'Suites Catalog & Booking Confirmation Lookup',
    caption: 'Date-range availability filters, suite categories, and guest booking lookup.',
  },
];

const ARCHITECTURE_LAYERS = [
  {
    layer: '01 · Presentation & Routing (app/)',
    tech: 'Next.js 15 App Router, React 19, Tailwind CSS v4, Motion, Lucide',
    summary: 'Server metadata, robots.ts, dynamic sitemap.xml, PWA manifest, error boundaries, and 14 API routes.',
  },
  {
    layer: '02 · Feature Domains (features/ & widgets/)',
    tech: 'Feature-Sliced modules, Zod form checks, accessible ARIA landmarks',
    summary: 'Self-contained dining, rooms, reservations, services, offers, account, legal, and operations console views.',
  },
  {
    layer: '03 · Data Abstraction & Security (shared/)',
    tech: 'Firebase Client/Admin SDK, Firestore REST, Stripe Node SDK, RBAC engine',
    summary: 'Server-authoritative pricing calculation, origin verification, sliding-window rate limiting, and i18n RTL dictionaries.',
  },
  {
    layer: '04 · Contracts & Governance (contracts/, legal/, security/)',
    tech: 'Firestore Rules (997 lines), OpenAPI YAML, SQL DDL, GraphQL, CycloneDX SBOM',
    summary: 'Machine-readable schemas, automated secret/license scanners, and SHA-256 release manifests.',
  },
];

const TRANSFER_STEPS = [
  { step: '01', title: 'Offer & Qualification', desc: 'Buyer reviews live demo, /WEBSITE-SALE-PACKAGE dossier, and agrees on asset price via Flippa, Acquire.com, or direct LOI.' },
  { step: '02', title: 'Asset Purchase Agreement', desc: 'Execute standard IP assignment / commercial sale agreement specifying code, documentation, and transition window.' },
  { step: '03', title: 'Escrow Funding', desc: 'Buyer deposits purchase funds into Escrow.com (or marketplace-integrated escrow) prior to source transfer.' },
  { step: '04', title: 'Sanitized Asset Handover', desc: 'Seller transfers clean source archive, private repository, documentation bundle, and SHA-256 checksum manifest.' },
  { step: '05', title: 'Clean-Env Inspection', desc: 'Buyer provisions fresh Firebase/Stripe keys, runs npm install, lint, tsc, unit tests, and production build during inspection period.' },
  { step: '06', title: 'Escrow Release & Support', desc: 'Upon sign-off, escrow releases funds and seller completes the agreed post-sale technical Q&A transition window.' },
];

const FAQS = [
  {
    q: 'Does this asset have existing live revenue, traffic, or active hotel customers?',
    a: 'No. In strict due-diligence terms, Maison Valmont is a Ready-to-Launch, pre-revenue full-stack software asset with zero claimed traffic, zero active paying tenants, and zero fabricated metrics. Valuation is anchored strictly to engineering replacement cost.',
  },
  {
    q: 'Are any API keys, seller Firebase credentials, or personal data included in the transfer?',
    a: 'No. All distributable configurations use sanitized placeholders, automated secret scanning (scripts/scan-secrets.mjs) verifies zero leaked keys or personal email residues, and the buyer provisions fresh Firebase, Stripe, and Resend credentials upon deployment.',
  },
  {
    q: 'What databases and payment gateways are wired into production routes?',
    a: 'Production API routes (/api/orders, /api/payments/intent, /api/admin/bootstrap, /api/gdpr) integrate natively with Firebase Auth, Cloud Firestore (client SDK + REST), and Stripe PaymentIntents/Webhooks. An isolated mock adapter is available via NEXT_PUBLIC_DATA_ADAPTER="mock" for zero-credential UI previews, alongside SQL/OpenAPI/GraphQL contracts.',
  },
  {
    q: 'Are there any third-party license disclosures I should know before buying?',
    a: 'Direct runtime dependencies use permissive MIT, Apache-2.0, and ISC licenses, and typography uses Google Fonts under SIL OFL 1.1. Two transitive/optional disclosures are documented transparently in legal/THIRD_PARTY_NOTICES.md: optional sharp Linux addon (@img/sharp-libvips-linux-x64 under LGPL-3.0-or-later) and valid-url (UNKNOWN license field via firebase-tools CLI devDependency). Additionally, bundled raster images in public/images/ carry UNVERIFIED external provenance in ip-evidence/ASSET_PROVENANCE.md—buyers should replace them with brand-owned photography or freshly licensed media before commercial launch.',
  },
  {
    q: 'What transition support is included after escrow closes?',
    a: 'Included with the asset transfer is a 14-day async technical Q&A handover covering Firebase project setup, Firestore rules deployment, Stripe webhook configuration, and initial tenant_owner bootstrap.',
  },
];

export function BuyAcquisitionExperience() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [offerAmount, setOfferAmount] = useState('$18,500');
  const [marketplace, setMarketplace] = useState('Escrow.com / Direct');
  const [notes, setNotes] = useState('');
  const [copiedBrief, setCopiedBrief] = useState(false);

  const generatedBrief = [
    'ACQUISITION INQUIRY — MAISON VALMONT ENTERPRISE HOSPITALITY PLATFORM (v2.0.0)',
    `Buyer / Entity: ${buyerName.trim() || '[Not provided]'}`,
    `Reply Email: ${buyerEmail.trim() || '[Not provided]'}`,
    `Proposed Structure / Channel: ${marketplace}`,
    `Indicative Offer: ${offerAmount.trim() || '$18,500'}`,
    `Questions / Diligence Notes: ${notes.trim() || 'Requesting walkthrough of /WEBSITE-SALE-PACKAGE and escrow timeline.'}`,
  ].join('\n');

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(generatedBrief);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2500);
    } catch {
      setCopiedBrief(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-20">
      {/* 1. Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-stone-200 dark:border-stone-800 pb-12">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-stone-500">
            <span className="inline-flex items-center gap-1.5 text-[var(--mv-accent)] dark:text-emerald-400 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Ready-to-Launch Asset · v{licensing.version}
            </span>
            <span aria-hidden="true">·</span>
            <span>Pre-Revenue Code &amp; IP Sale</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08]">
            Acquire Maison Valmont — Full-Stack Multi-Tenant Hospitality SaaS
          </h1>

          <p className="text-base text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
            Complete Next.js 15, React 19, TypeScript, Firebase Firestore, and Stripe hospitality platform combining a 12-route luxury guest storefront, guest GDPR portal, and 14-role operations console (KDS, POS, Room Rack, Theme Studio). Offered strictly on verified codebase &amp; engineering replacement value with zero claimed traffic or revenue.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#contact"
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--mv-accent)] text-white px-5 py-3 text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <span>Request Information</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            </a>
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 px-5 py-3 text-sm font-medium hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <span>Open Live Read-Only Demo</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </Link>
            <a
              href="#included"
              className="text-sm font-medium text-stone-600 dark:text-stone-300 hover:underline px-2 py-2"
            >
              View Verified Deliverables
            </a>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4 text-xs">
          <p className="font-semibold text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            Verified Asset Snapshot (Fact-Checked)
          </p>
          <dl className="grid grid-cols-2 gap-4 border-t border-stone-100 dark:border-stone-800 pt-4">
            <div>
              <dt className="text-stone-500">Asset Class</dt>
              <dd className="font-semibold mt-0.5">Full-Stack Web App / SaaS</dd>
            </div>
            <div>
              <dt className="text-stone-500">Audit Status</dt>
              <dd className="font-semibold font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">Ready-to-Launch</dd>
            </div>
            <div>
              <dt className="text-stone-500">App Routes / APIs</dt>
              <dd className="font-mono font-semibold mt-0.5">12 Pages · 14 API Groups</dd>
            </div>
            <div>
              <dt className="text-stone-500">Security Rules</dt>
              <dd className="font-mono font-semibold mt-0.5">997-Line Default-Deny</dd>
            </div>
            <div>
              <dt className="text-stone-500">Automated Specs</dt>
              <dd className="font-mono font-semibold mt-0.5">27 Passing Unit Specs</dd>
            </div>
            <div>
              <dt className="text-stone-500">Asking / Floor</dt>
              <dd className="font-mono font-semibold mt-0.5">$18,500 / $14,000</dd>
            </div>
          </dl>
          <p className="text-[11px] text-stone-500 leading-relaxed border-t border-stone-100 dark:border-stone-800 pt-3">
            Honest disclosure: Pre-revenue software asset with 0 active commercial subscribers. Buyers should replace sample hospitality images (flagged <code className="font-mono">UNVERIFIED</code> in asset ledger) prior to public brand launch.
          </p>
        </div>
      </section>

      {/* 2. Included Items */}
      <section id="included" className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-stone-500">01 · Verified Scope</p>
          <h2 className="font-display text-3xl font-semibold">What the Buyer Receives</h2>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Every deliverable listed below exists directly in the repository and has been verified against source files.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {INCLUDED_DELIVERABLES.map((item) => (
            <div
              key={item.title}
              className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4 text-[var(--mv-accent)] shrink-0" aria-hidden="true" />
                <h3>{item.title}</h3>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5b. Business Model & Growth Opportunities */}
      <section id="business-model" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
          <p className="text-xs font-mono uppercase tracking-wider text-stone-500">04b · Monetization Paths</p>
          <h2 className="font-display text-2xl font-semibold">Business Model</h2>
          <ul className="space-y-2 text-xs text-stone-600 dark:text-stone-400 leading-relaxed list-disc ps-4">
            <li><strong>Direct Operator Commerce:</strong> Commission-free direct dining orders, table deposits, and room reservations processed through Stripe PaymentIntents (<code className="font-mono">/api/payments/intent</code>).</li>
            <li><strong>White-Label Hospitality Agency:</strong> Rebrand runtime themes (<code className="font-mono">shared/theme/</code>), branch slugs, and copy via onboarding setup retainers plus monthly maintenance agreements.</li>
            <li><strong>Multi-Tenant Vertical SaaS:</strong> Activate per-tenant licensing enforcement (<code className="font-mono">commercial/license-verifier.mjs</code>) and sell tiered monthly subscriptions to boutique hotels and restaurants.</li>
          </ul>
        </div>
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
          <p className="text-xs font-mono uppercase tracking-wider text-stone-500">04c · Post-Acquisition Upside</p>
          <h2 className="font-display text-2xl font-semibold">Growth Opportunities</h2>
          <ul className="space-y-2 text-xs text-stone-600 dark:text-stone-400 leading-relaxed list-disc ps-4">
            <li>Launch pilot hospitality properties with zero per-cover third-party OTA/booking commissions.</li>
            <li>Connect an editorial PMS / Channel Manager webhook alongside existing <code className="font-mono">contracts/openapi.yaml</code> and PostgreSQL blueprint routes.</li>
            <li>Activate optional Gemini concierge features (<code className="font-mono">@google/genai</code>) or gift-voucher campaigns on <code className="font-mono">/offers</code>.</li>
          </ul>
        </div>
      </section>

      {/* 3. Interactive Live Demo Routes */}
      <section id="demo" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase tracking-wider text-stone-500">02 · Live Interactive Walkthrough</p>
            <h2 className="font-display text-3xl font-semibold">Live Application Routes</h2>
          </div>
          <p className="text-xs text-stone-500 max-w-md">
            Live Firebase persistence activates with project credentials; switch to <code className="font-mono">NEXT_PUBLIC_DATA_ADAPTER=&quot;mock&quot;</code> for instant seeded preview data.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {DEMO_ROUTES.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className="group rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-1.5 hover:border-[var(--mv-accent)] transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-mono text-[var(--mv-accent)] dark:text-emerald-400">
                <span>{route.href}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold">{route.label}</p>
              <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">{route.scope}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Verified Screenshots */}
      <section id="screenshots" className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-stone-500">03 · Captured From Running Build</p>
          <h2 className="font-display text-3xl font-semibold">Application Screenshots</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SCREENSHOTS.map((shot) => (
            <figure
              key={shot.src}
              className="rounded-xl overflow-hidden bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800"
            >
              <div className="relative aspect-[16/10] bg-stone-100 dark:bg-stone-800 border-b border-stone-200 dark:border-stone-800">
                <Image
                  src={shot.src}
                  alt={shot.title}
                  fill
                  referrerPolicy="no-referrer"
                  className="object-cover object-top"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>
              <figcaption className="p-4 space-y-1">
                <p className="text-sm font-semibold">{shot.title}</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">{shot.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 5. Architecture & Stack */}
      <section id="architecture" className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-stone-500">04 · System Engineering</p>
          <h2 className="font-display text-3xl font-semibold">Four-Layer Architecture &amp; Tech Stack</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ARCHITECTURE_LAYERS.map((item, idx) => (
            <div
              key={item.layer}
              className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--mv-accent)] dark:text-emerald-400">
                {idx === 0 && <Layers className="w-4 h-4" aria-hidden="true" />}
                {idx === 1 && <Code2 className="w-4 h-4" aria-hidden="true" />}
                {idx === 2 && <Database className="w-4 h-4" aria-hidden="true" />}
                {idx === 3 && <FileCheck2 className="w-4 h-4" aria-hidden="true" />}
                <span>{item.layer}</span>
              </div>
              <p className="text-sm font-semibold">{item.tech}</p>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{item.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Escrow Transfer Process */}
      <section id="transfer" className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-stone-500">05 · Risk-Managed Closing</p>
          <h2 className="font-display text-3xl font-semibold">Escrow-Backed Transfer Process</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TRANSFER_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2"
            >
              <span className="text-xs font-mono font-semibold text-[var(--mv-accent)] dark:text-emerald-400">
                STEP {item.step}
              </span>
              <h3 className="text-sm font-semibold">{item.title}</h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Valuation & Pricing */}
      <section id="pricing" className="rounded-2xl bg-stone-900 text-stone-100 p-6 sm:p-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">06 · Replacement-Cost Valuation</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold">
              Asking Price: $18,500 <span className="text-lg font-normal text-stone-400">(Open to Reasonable Offers)</span>
            </h2>
            <p className="text-sm text-stone-300 leading-relaxed">
              Anchored conservatively against senior engineering replacement cost (~$29,000–$38,000 across frontend, API routes, RBAC, Firestore security rules, Stripe checkout, contracts, and compliance automation), discounted for pre-revenue status with a documented <strong>$14,000 floor price</strong> for clean full-IP assignment.
            </p>
          </div>
          <div className="rounded-xl bg-stone-800/80 border border-stone-700 p-5 space-y-2 text-xs shrink-0 min-w-[260px]">
            <p className="font-semibold text-sm text-white">Estimated Monthly Running Cost</p>
            <div className="flex justify-between text-stone-300">
              <span>Hosting (Vercel / Cloud Run)</span>
              <span className="font-mono">$0 – $20/mo</span>
            </div>
            <div className="flex justify-between text-stone-300">
              <span>Firebase Auth + Firestore</span>
              <span className="font-mono">$0 – $25/mo</span>
            </div>
            <div className="flex justify-between text-stone-300">
              <span>Stripe Processing</span>
              <span className="font-mono">2.9% + $0.30/txn</span>
            </div>
            <div className="flex justify-between text-stone-300">
              <span>Resend Transactional Email</span>
              <span className="font-mono">$0 – $20/mo</span>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section id="faq" className="space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-stone-500">07 · Buyer Due Diligence FAQ</p>
          <h2 className="font-display text-3xl font-semibold">Frequently Asked Questions</h2>
        </div>
        <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-start flex items-center justify-between gap-4 text-sm font-medium hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. Contact / Offer Builder CTA */}
      <section id="contact" className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 sm:p-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[var(--mv-accent)] dark:text-emerald-400">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Direct &amp; Escrow Inquiries</span>
          </div>
          <h2 className="font-display text-3xl font-semibold">Request Information &amp; Offer Terms</h2>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            Compose your non-binding inquiry or LOI summary below and copy it for submission through Flippa, Acquire.com, Escrow.com, or direct legal contact (<code className="font-mono">{licensing.contactEmail}</code>).
          </p>
          <div className="space-y-3 text-xs pt-2">
            <div>
              <label htmlFor="inq-name" className="block font-medium mb-1">Buyer Name / Organization</label>
              <input
                id="inq-name"
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="e.g., Horizon Hospitality Holdings"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="inq-email" className="block font-medium mb-1">Reply Email</label>
                <input
                  id="inq-email"
                  type="email"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="acquisitions@buyer.example"
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                />
              </div>
              <div>
                <label htmlFor="inq-offer" className="block font-medium mb-1">Indicative Offer</label>
                <input
                  id="inq-offer"
                  type="text"
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 font-mono"
                />
              </div>
            </div>
            <div>
              <label htmlFor="inq-channel" className="block font-medium mb-1">Preferred Closing Channel</label>
              <select
                id="inq-channel"
                value={marketplace}
                onChange={(e) => setMarketplace(e.target.value)}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2"
              >
                <option value="Escrow.com / Direct">Escrow.com / Direct Asset Sale</option>
                <option value="Flippa Escrow">Flippa Marketplace Escrow</option>
                <option value="Acquire.com Escrow">Acquire.com Guided Escrow</option>
              </select>
            </div>
            <div>
              <label htmlFor="inq-notes" className="block font-medium mb-1">Diligence Questions</label>
              <textarea
                id="inq-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Specify timeline, requested walkthrough items, or technical questions..."
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-stone-500">Generated Offer Summary</p>
            <pre className="whitespace-pre-wrap font-mono text-xs text-stone-800 dark:text-stone-200 leading-relaxed bg-white dark:bg-stone-900 rounded-lg border border-stone-200 dark:border-stone-800 p-4">
              {generatedBrief}
            </pre>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCopyBrief()}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2.5 text-xs font-medium hover:opacity-90"
            >
              {copiedBrief ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              <span>{copiedBrief ? 'Copied Offer Brief' : 'Copy Offer Brief'}</span>
            </button>
            <a
              href={`mailto:${licensing.contactEmail}?subject=${encodeURIComponent('Acquisition Inquiry — Maison Valmont Hospitality Platform')}&body=${encodeURIComponent(generatedBrief)}`}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2.5 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <span>Open in Email Client</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
