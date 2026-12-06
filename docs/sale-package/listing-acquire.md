# Acquire.com Asset Opportunity Listing

* **Headline:** Pre-Revenue Full-Stack Multi-Tenant Hotel & Restaurant SaaS Platform (Next.js 15 + Firebase + Stripe)
* **Listing Type:** Software Code / IP Asset Sale (Pre-Revenue)
* **Asking Price:** **$18,500 USD** *(Open to Reasonable Offers)*
* **TTM Revenue / Profit:** **$0 / $0** *(No historical revenue)*
* **Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Firebase Auth & Cloud Firestore, Stripe Node SDK, Zod, Docker.

---

## Executive Summary

Built to save hospitality startups, boutique hotel groups, or digital agencies 300+ engineering hours on multi-branch reservations, online ordering, staff RBAC, and PCI-safe Stripe payment orchestration.

### What the Buyer Receives
1. **14 App Router Pages:** Public storefront (`/`), dietary dining menu (`/menu`), SVG dining floor map (`/reservations`), suites catalog & lookup (`/rooms`), spa/halls (`/services`), promos/loyalty (`/offers`), heritage/events/location pages, GDPR guest portal (`/account`), Operations Console (`/admin` with KDS, Room Rack, RBAC, Theme Studio), governance (`/legal`), read-only seeded sandbox (`/demo`), and acquisition page (`/buy`).
2. **14 Server API Route Groups:** Origin verification, sliding-window IP throttling, server-authoritative order & room total calculation, Stripe `PaymentIntent` creation + signature-verified webhooks, atomic one-time `tenant_owner` bootstrap (`/api/admin/bootstrap`), GDPR export/erasure (`/api/gdpr`), and `/api/health` / `/api/ready` checks.
3. **Database Security & Contracts:** 997-line ESLint-verified default-deny `firestore.rules`, `firestore.indexes.json`, PostgreSQL DDL mirror (`contracts/database-blueprint.sql`), OpenAPI 3.x spec, and GraphQL schema.
4. **Release Integrity & Transfer Dossier:** `27` passing automated `node:test` specs, SHA-256 `release-manifest.json`, zero-secret verification (`scripts/scan-secrets.mjs`), Docker/Vercel/Netlify configs, and complete `/WEBSITE-SALE-PACKAGE` + `docs/sale-package/`.

### Business Model & Growth Upside
* Operate directly for a boutique hospitality brand eliminating 15%–25% third-party OTA/delivery commissions.
* White-label to regional hotels and fine-dining venues as an agency solution or recurring multi-tenant SaaS.
* Expand using existing SQL/OpenAPI contracts (PMS integrations) or optional Gemini server endpoints (`@google/genai`).

### Honest Pre-Launch Disclosures
* Pre-revenue asset (`$0` MRR, `0` paying customers, `0` traffic data).
* Bundled sample photography (`public/images/*.jpg`) is flagged `UNVERIFIED` in the asset provenance ledger and should be swapped for licensed photography prior to public launch.
* Buyer provisions fresh Firebase, Stripe, and optional Resend/Gemini credentials; zero seller secrets or personal data exist in the transfer bundle.

### Transition & Closing
Guided closing exclusively via **Escrow.com / Acquire.com Escrow** including a clean-environment inspection window and **14 days of async onboarding Q&A** covering Firebase rules deployment, Stripe webhook configuration, and admin bootstrap. Open to reasonable offers.
