# 13 — Replacement-Cost Valuation, Marketplace Listings & Escrow Transfer Plan (Phases 6–8)

---

## Part A — Asset Valuation Worksheet (Phase 6)

### 1. Engineering Replacement-Cost Breakdown

Because Maison Valmont has **$0 historical revenue and 0 active users**, valuation is grounded exclusively in verified source complexity and senior full-stack replacement cost (benchmarking **$95–$125/hr** senior product engineering rates):

| Component Verified in Codebase | Codebase Scope & Artifacts | Est. Senior Hours | Conservative Replacement Cost |
| --- | --- | ---: | ---: |
| **UI/UX & Design System** | Multi-brand CSS custom properties, EN/FR/AR RTL localization, light/dark themes, responsive tokens (`app/globals.css`, `shared/i18n/`, `shared/theme/`) | 35–45 hrs | **$3,500 – $4,500** |
| **Frontend App (13 Routes)** | `/`, `/menu`, `/reservations` (SVG floor map), `/rooms` (360° tour), `/services`, `/offers`, `/about`, `/events`, `/location`, `/account`, `/admin` (KDS/POS/Room Rack/RBAC/Theme Studio), `/legal`, `/buy` | 90–115 hrs | **$9,000 – $11,500** |
| **Backend APIs (14 Route Groups)** | Next.js App Router handlers (`orders`, `reservations`, `bookings`, `menus`, `rooms`, `offers`, `inquiries`, `gdpr`, `payments/*`, `admin/*`, `health`, `ready`, `telemetry`, `license/verify`) with rate limiting & origin checks | 45–60 hrs | **$4,500 – $6,000** |
| **Database Contracts & Security Rules** | 997-line default-deny `firestore.rules`, `firestore.indexes.json`, `contracts/database-blueprint.sql`, `contracts/erd.md`, `contracts/openapi.yaml`, `contracts/graphql-schema.graphql` | 35–45 hrs | **$3,800 – $4,800** |
| **Auth, 14-Role RBAC & GDPR Compliance** | Firebase Auth flows, atomic one-time `tenant_owner` claim bootstrap, role guards, consent/export/erasure endpoints | 25–35 hrs | **$2,800 – $3,800** |
| **Stripe Checkout & External Integrations** | Authoritative server pricing, Stripe `PaymentIntent` creation, HMAC webhook verification, optional Resend email & Gemini SDK wiring | 20–28 hrs | **$2,200 – $3,000** |
| **Automated Tests, Tooling & M&A Package** | 27 passing `node:test` specs, static Firestore rules checks, secret/license scanners, CycloneDX SBOM, GitHub CI, `Dockerfile`, Vercel/Netlify configs, `/WEBSITE-SALE-PACKAGE` | 30–40 hrs | **$3,200 – $4,400** |
| **Total Gross Replacement Cost** | — | **280–368 hrs** | **$29,000 – $38,000** |

### 2. Commercial Adjustments (Zero Fabricated Goodwill)

| Valuation Factor | Audited Reality | Monetary Adjustment |
| --- | --- | ---: |
| **Domain Authority & Brand Equity** | Showcase brand ("Maison Valmont"); domain not active/ranked | **$0** |
| **Historical Organic Traffic / SEO** | 0 verified analytics history | **$0** |
| **Active Paying Customers / Users** | 0 tenants, 0 live accounts | **$0** |
| **Historical MRR / Profit Multiples** | $0 historical revenue | **$0** |
| **Pre-Revenue Turnkey Discount & Risk Adjustment** | Accounts for buyer setup of external Firebase/Stripe/media assets | **-$10,500 to -$19,500** |

### 3. Pricing Position

* **Recommended Asking Price:** **$18,500 USD** (~36%–51% discount below raw engineering replacement cost)
* **Documented Floor Price:** **$14,000 USD** (minimum threshold for full IP assignment & clean handover)
* **Standard Buyer Negotiation Wording:**
  > *"Priced on verified full-stack engineering replacement value (~$29,000–$38,000 across 13 App Router pages, 14 API route groups, 997-line Firestore security rules, Stripe PaymentIntents/webhooks, 14-role RBAC, and automated compliance tooling). Pre-revenue asset offered at $18,500 asking — **open to reasonable offers** from qualified hospitality operators, agencies, or SaaS builders closing cleanly via Escrow."*

---

## Part B — Ready-to-Publish Marketplace Listings (Phase 7)

*(Note: Live walkthrough hosted at the app's standalone `/buy` acquisition dossier route.)*

### Option 1 — Flippa Listing Copy (Recommended Primary Marketplace)

* **Listing Title:** Ready-to-Launch Full-Stack Hospitality SaaS & Luxury Hotel/Dining Platform (Next.js 15, Firebase, Stripe)
* **Monthly Revenue:** `$0` *(Pre-Revenue / Ready-to-Launch Engineering Asset)*
* **Monthly Profit:** `$0`
* **Monthly Pageviews:** `0` *(Pre-launch codebase transfer)*
* **Asking Price:** `$18,500` *(Open to Offers · Escrow Included)*

**Listing Description:**
> **Maison Valmont (v2.0.0)** is a **Ready-to-Launch**, full-stack multi-tenant hospitality operations and booking platform engineered with **Next.js 15, React 19, TypeScript, Tailwind CSS v4, Firebase Auth/Firestore, and Stripe**.
>
> Rather than a static UI template, this is a working end-to-end architecture with strict server-side pricing validation, 997 lines of ESLint-validated Firestore Security Rules, 14-role RBAC, GDPR export/erasure endpoints, and an executive Operations Console (`/admin`) featuring Kitchen Display System (KDS), POS/Room Rack views, RBAC permissions, and runtime Theme Studio.
>
> **What the Buyer Receives:**
> - **13 App Router Pages:** Public storefront (`/`), dining menu + QR code menu (`/menu`), SVG dining floor-map reservations (`/reservations`), suites & 360° tour (`/rooms`), thermal spa (`/services`), offers/loyalty (`/offers`), heritage (`/about`), events & branch locator (`/events`, `/location`), guest GDPR portal (`/account`), Operations Console (`/admin`), licensing dashboard (`/legal`), and acquisition showcase (`/buy`).
> - **14 Production API Route Groups:** Orders, reservations, room bookings, Stripe PaymentIntents & HMAC-verified webhooks, atomic one-time `tenant_owner` bootstrap (`/api/admin/bootstrap`), GDPR data export/erasure (`/api/gdpr`), readiness/health probes, and Web Vitals telemetry.
> - **Database & Interface Contracts:** 997-line `firestore.rules`, `firestore.indexes.json`, SQL DDL blueprint (`contracts/database-blueprint.sql`), OpenAPI 3.x YAML, GraphQL schema, and Zod validation schemas.
> - **Quality & Verification Suite:** 27 passing automated tests, zero TypeScript/ESLint errors, automated secret/PII scanner (`scan-secrets.mjs`), CycloneDX SBOM, GitHub Actions CI, Docker standalone build, and Vercel/Netlify deployment configs.
> - **Multilingual & RTL Ready:** Complete English, French, and Arabic (RTL) dictionaries plus multi-currency display switcher.
>
> **Transparent Pre-Revenue Disclosures:**
> - Historical revenue, MRR, and live traffic are **$0** — valued solely on engineering replacement cost.
> - Sample hospitality images inside `public/images/` carry `UNVERIFIED` external provenance and should be replaced with buyer-owned photography or freshly licensed media before commercial launch.
> - Buyer connects their own fresh Firebase project, Stripe keys, and optional Resend/Gemini credentials (zero seller secrets are shipped).
>
> **Transition Support:** Includes 14 days of async technical Q&A covering Firebase provisioning, Firestore rules/indexes deployment, Stripe webhook setup, and initial `tenant_owner` bootstrap. Closing handled exclusively via Flippa Escrow / Escrow.com. Open to reasonable offers.

---

### Option 2 — Acquire.com Listing Copy (Startup Asset / Code Acquisition Format)

* **Headline:** Pre-Revenue Full-Stack Multi-Tenant Hotel & Restaurant SaaS Platform — Next.js 15 + Firebase + Stripe (Built & Audited)
* **Category:** SaaS / Software Code Asset (Pre-Revenue)
* **Asking Price:** `$18,500` *(Open to Offers)*
* **TTM Revenue / Profit:** `$0 / $0`
* **Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Firebase Auth & Cloud Firestore, Stripe Node SDK, Zod, Docker, Vercel.

**Opportunity Summary:**
> Built for hospitality groups, boutique hotel operators, or software agencies launching a vertical SaaS for multi-branch restaurants and hotels without spending 300+ engineering hours building booking engines, RBAC, and payment security from scratch.
>
> **Key Engineering Assets Included:**
> 1. Guest-facing luxury web app across 13 routes with interactive SVG dining floor-map reservations, 360° suite exploration, QR digital menus, EN/FR/AR (RTL) i18n, and PWA service worker.
> 2. Staff Operations Console (`/admin`) protected by one-time secret `tenant_owner` claim bootstrap and 14 granular hospitality roles (`front_desk`, `kitchen_staff`, `sommelier`, `housekeeping`, `accountant`, etc.).
> 3. Authoritative server-side Stripe checkout (`/api/payments/intent` + signed webhook handler), GDPR `/api/gdpr` export/deletion, and 997-line default-deny `firestore.rules` validated with `@firebase/eslint-plugin-security-rules`.
> 4. Complete `/WEBSITE-SALE-PACKAGE` (architecture diagrams, installation/deployment guides, SQL/OpenAPI/GraphQL contracts, SHA-256 checksums) plus live interactive showcase at `/buy`.
>
> **Why Selling / Honest State:** Ready-to-Launch pre-revenue build (`$0` MRR, `0` customers) awaiting buyer commercialization. Clean IP templates and automated verification suite pass out of the box; buyer provides fresh cloud credentials and commercial photography prior to public launch. Closing via Escrow.com / Acquire.com Escrow with 14-day technical handover.

---

## Part C — Secure Transfer Plan & Pre-Sale Hygiene (Phase 8)

### 1. Pre-Sale "NEVER SHARE" List (Strictly Protected Before Closing)

Do **NOT** send any of the following prior to cleared Escrow funding:
* Raw local `.env` or `.env.local` files or any real `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, or `GEMINI_API_KEY`.
* Seller Firebase service account JSON files, private `.pem`/`.key` certificates, or seller personal Google account credentials.
* Seller real `firebase-applet-config.json` containing live project IDs or API keys (share **only** `firebase-applet-config.example.json` or sanitized placeholders).
* Unsanitized `commercial/records/` or `commercial/certificates/` customer data (must contain only `.gitkeep`).
* Any personal email addresses (verified absent by `node scripts/scan-secrets.mjs`).
* Private GitHub repository write access before Escrow funds are verified secured.

### 2. Six-Step Escrow.com Transfer Protocol

1. **Escrow Creation & APA Execution:** Buyer and Seller open a software IP asset transaction on **Escrow.com** (or Flippa/Acquire integrated escrow) with a **5–7 business day inspection period**, attaching the signed Asset Purchase Agreement & IP Assignment addendum.
2. **Buyer Funds Escrow:** Escrow verifies and holds cleared payment (`$14,000–$18,500`) prior to any source delivery.
3. **Clean Asset Delivery:** Seller transfers a clean, sanitized archive of `/WEBSITE-SALE-PACKAGE` (verified against `SHA256SUMS.txt` and `0` findings from `node scripts/scan-secrets.mjs`) or invites Buyer to a clean private GitHub repository and transfers ownership.
4. **Domain / DNS & Legal Template Completion (If Applicable):** If acquiring any brand domain alongside the code, push/unlock EPP auth code inside Escrow registrar transfer; Seller provides clean IP assignment wording so Buyer replaces `[OWNER_LEGAL_NAME]` / `[CONTACT_EMAIL]` / `[JURISDICTION]` in `LICENSE` and `/legal/*`.
5. **Buyer Clean-Environment Verification (Inspection Window):** Buyer clones/extracts `11-Source-Code` into a fresh machine, runs:
   - `npm install`
   - `npx tsc --noEmit && npm run lint && npx eslint firestore.rules`
   - `npx tsx --test tests/*.test.ts`
   - `node scripts/scan-secrets.mjs`
   - `npm run build`
   and deploys to their own fresh Firebase project + Stripe test account to verify `/api/ready` and `/admin` bootstrap.
6. **Escrow Release & 14-Day Handover:** Buyer accepts inspection milestone; Escrow disburses funds to Seller; Seller completes 14-day async Q&A transition and permanently purges any temporary buyer setup staging copies.

### 3. Post-Sale Granular Transfer & Rotation Checklist

| Domain / System | Handover Action | Owner | Verified |
| --- | --- | --- | :---: |
| **Source Code Archive** | Deliver `WEBSITE-SALE-PACKAGE/11-Source-Code` + `SHA256SUMS.txt` + GitHub repo ownership transfer | Seller → Buyer | [ ] |
| **GitHub Repo & Actions** | Confirm `.github/workflows/ci.yml` passes cleanly on Buyer's repo fork/transfer | Buyer | [ ] |
| **Domain / DNS (if sold)** | Unlock domain, issue EPP code, confirm WHOIS & DNS A/CNAME update | Seller → Buyer | [ ] |
| **Firebase Project & Auth** | Buyer creates **new** Firebase project (do NOT share seller personal GCP account), configures Email/Password + Google OAuth, populates `.env` / hosting secrets | Buyer | [ ] |
| **Firestore Database & Rules** | Buyer runs `firebase deploy --only firestore:rules,firestore:indexes` and confirms indexes Active | Buyer | [ ] |
| **Stripe Billing** | Buyer creates own Stripe keys + webhook endpoint (`/api/payments/webhook`), sets `STRIPE_SECRET_KEY` & `STRIPE_WEBHOOK_SECRET` | Buyer | [ ] |
| **Resend / Gemini (Optional)** | Buyer generates fresh `RESEND_API_KEY` and optional `GEMINI_API_KEY` | Buyer | [ ] |
| **Secret & Salt Rotation** | Buyer generates brand-new random strings for `ADMIN_BOOTSTRAP_SECRET`, `LICENSE_SIGNING_SECRET`, and `BUILD_SALT` | Buyer | [ ] |
| **First-Run Admin Claim** | Buyer signs into `/account`, runs one-time `/api/admin/bootstrap`, verifies `409 Conflict` lock afterwards | Buyer | [ ] |
| **Visual Media & Legal Swap** | Buyer replaces `UNVERIFIED` sample images in `public/images/` and completes legal owner details in `.env` + `/legal/*` | Buyer | [ ] |
