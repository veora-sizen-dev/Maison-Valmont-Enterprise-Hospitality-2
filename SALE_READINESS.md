# Maison Valmont — Sale Readiness & Verification Ledger

**Product:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0`)  
**Final Readiness Status:** **Ready-to-Launch** *(Automated build, strict TypeScript, ESLint, Firestore static rules checks, secret scanning, release manifest generation, and all 27 unit specs pass; external buyer credentials — Firebase, Stripe, Resend — live Java Firestore emulator checks, and `UNVERIFIED` sample photo replacement remain buyer-provisioned at launch.)*

---

## 1. Execution Status Matrix (Final Verified State)

| # | Requirement | Final Status | Verified Evidence |
| --- | :--- | :---: | :--- |
| **SEC-1** | No API keys, tokens, passwords, private keys, or personal `.env` leaked | **DONE** | `scripts/scan-secrets.mjs` (`0` findings); sanitized `.env.example` & `firebase-applet-config.example.json`. |
| **SEC-2** | `.env.example` placeholder-only & `.env*` ignored in `.gitignore` | **DONE** | `.env.example`, `.gitignore` (`.env*` & `!.env.example`). |
| **SEC-3** | Zero server secrets prefixed with `NEXT_PUBLIC_` or bundled client-side | **DONE** | `shared/config/env.ts`; all private secrets strictly server-side (`process.env`). |
| **1** | **Classify** (`docs/sale-package/01-Overview.md`) | **DONE** | `docs/sale-package/01-Overview.md` and `WEBSITE-SALE-PACKAGE/01-Overview/README.md`. |
| **2** | **Audit and Fix** (`next.config.ts`, auth, SEO, a11y, responsiveness, audit report) | **DONE** | `docs/sale-package/audit-report.md`, `next.config.ts` (`Strict-Transport-Security`, CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), `app/robots.ts`, `app/sitemap.ts`. |
| **3** | **Build `WEBSITE-SALE-PACKAGE/`** (`01`–`13` + Mermaid architecture + `"No data available"`) | **DONE** | `WEBSITE-SALE-PACKAGE/01-Overview/` through `13-Transfer-Checklist/` (Mermaid diagrams in `06-Architecture/ARCHITECTURE.md`; explicit `"No data available"` clauses in `08` & `09`). |
| **4** | **Document Ownership** (deps, licenses, fonts, icons, images, AI disclosure, blockers) | **DONE** | `legal/THIRD_PARTY_NOTICES.md`, `ip-evidence/ASSET_PROVENANCE.md`, `WEBSITE-SALE-PACKAGE/07-IP-and-Licenses/OWNERSHIP_AND_LICENSES.md`. |
| **5** | **Release Integrity** (`scripts/release-manifest.mjs`, `release-manifest.json`, `"release:manifest"`) | **DONE** | `scripts/release-manifest.mjs`, `release-manifest.json`, `package.json#scripts["release:manifest"]`. |
| **6** | **Demo & Video Script** (`/demo` read-only `noindex` seeded mock route + video script) | **DONE** | `app/demo/page.tsx` (`robots: { index: false, follow: false }`), `features/demo/ReadOnlyDemoExperience.tsx`, `docs/sale-package/demo-script.md`. |
| **7** | **Valuation** (`docs/sale-package/valuation.md`) | **DONE** | `docs/sale-package/valuation.md` ($30.6k–$40.2k replacement cost; $18,500 asking / $14,000 floor; `$0` goodwill adjustments). |
| **8** | **Sales Page** (`app/buy/page.tsx` with `/demo` link, business model, growth upside, Request Information CTA) | **DONE** | `app/buy/page.tsx` and `features/sale/BuyAcquisitionExperience.tsx`. |
| **9** | **Marketplace Listings** (`listing-flippa.md`, `listing-acquire.md`) | **DONE** | `docs/sale-package/listing-flippa.md` and `docs/sale-package/listing-acquire.md`. |
| **10** | **Secure Transfer Plan** (`docs/sale-package/transfer-plan.md`) | **DONE** | `docs/sale-package/transfer-plan.md` and `WEBSITE-SALE-PACKAGE/13-Transfer-Checklist/TRANSFER_AND_VALUATION.md`. |

---

## 2. Change Log (Audit & Defect Remediation)

* `next.config.ts`: Added `Strict-Transport-Security: max-age=31536000; includeSubDomains` alongside existing `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy` headers.
* `app/robots.ts`: Added `/demo` to `disallow` directives alongside `/admin`, `/account`, and `/api/`.
* `app/demo/page.tsx` & `features/demo/ReadOnlyDemoExperience.tsx`: Built credential-free, read-only seeded sandbox marked `robots: { index: false, follow: false, nocache: true }` using `INITIAL_MOCK_DATA`.
* `scripts/release-manifest.mjs` & `package.json`: Created deterministic SHA-256 manifest generator via `node:crypto` registered under `npm run release:manifest` producing root `release-manifest.json`.
* `features/sale/BuyAcquisitionExperience.tsx`: Added direct `/demo` sandbox links, Business Model & Growth Opportunities sections, and explicit `"Request Information"` CTA.
* `WEBSITE-SALE-PACKAGE/06-Architecture/ARCHITECTURE.md`, `08-Analytics/ANALYTICS_REPORT.md`, `09-Financials/FINANCIALS.md`: Added Mermaid system & payment sequence diagrams and explicit `"No data available"` disclosures.
* `docs/sale-package/`: Created `01-Overview.md`, `audit-report.md`, `demo-script.md`, `valuation.md`, `listing-flippa.md`, `listing-acquire.md`, and `transfer-plan.md`.
* `middleware.ts`, `shared/lib/logger.ts`, `app/api/license/verify/route.ts`, `app/api/payments/webhook/route.ts`, `app/api/orders/route.ts`, `app/api/payments/intent/route.ts`: Added `x-request-id` correlation, `Cache-Control: no-store` on private/API routes, secret-redacted JSON logging, and runtime license verification endpoint.
* `app/layout.tsx`, `app/loading.tsx`, `app/global-error.tsx`, `shared/rum/RumObserver.tsx`, `app/api/telemetry/route.ts`: Upgraded typography to `next/font/google`, added route loading & global fatal error boundaries, and added `CLS` tracking alongside `LCP`.
* `app/privacy/page.tsx`, `app/terms/page.tsx`, `app/refund-policy/page.tsx`, `app/support/page.tsx`, `features/support/SupportPortalExperience.tsx`, `app/sitemap.ts`, `widgets/shell/GlobalShell.tsx`: Added commercial legal & support pages wired into sitemap and footer navigation.
* `scripts/backup-firestore.mjs`, `scripts/verify-release-budgets.mjs`, `.github/workflows/ci.yml`: Added Firestore catalog backup CLI (`npm run db:backup`) and replaced CI echo placeholder with automated release budget, header, SEO, and RUM checks (`npm run verify:release`).
