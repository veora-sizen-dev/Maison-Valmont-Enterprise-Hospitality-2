# 01 — Executive Overview, Asset Classification & Phase 2 Quality Report

## 1. Asset Classification (Phase 1)

* **Product Name:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0`)
* **Honest Readiness Label:** **Ready-to-Launch**
  *(Automated build, strict TypeScript, ESLint, Firestore static rules lint, secret scanning, and all 27 unit/compliance specs pass. Labeled **Ready-to-Launch** rather than "Production-ready" because live external credentials — Firebase project setup, `STRIPE_SECRET_KEY`, `RESEND_API_KEY` — live Firestore emulator execution with Java, owner legal entity completion in `/legal` template files, and commercial provenance verification for sample images in `public/images/` must be completed by the acquiring owner.)*
* **Primary Classification:** **Full-Stack Web Application with Backend APIs & Database / Multi-Tenant Hospitality SaaS Platform** (specifically a vertical hospitality & dining operations platform with guest portal and staff operations console — *not* a static site or simple frontend template).
* **Matching Sale Category:** SaaS / Full-Stack Hospitality Web Application (Code + IP + Documentation Asset).
* **Best-Fit Marketplace:**
  * **Flippa (Best Fit for Current Pre-Revenue State):** Matches pre-revenue, newly built full-stack web apps / SaaS starter assets with transparent replacement-cost valuation and Flippa Escrow support.
  * **Acquire.com (Secondary / Future Fit Once Monetized):** Acquire.com prioritizes SaaS businesses with active recurring revenue (ARR/MRR) and verified customer metrics; a pre-revenue listing faces stricter curation unless positioned under startup/asset-sale exceptions or paired with first pilot venues.
* **Revenue-Less vs Revenue-Generating Breakdown:**
  * **Currently Revenue-Generating:** **None ($0 historical MRR/ARR; 0 active paying tenants; 0 live traffic analytics).**
  * **Revenue-Capable Infrastructure Included:**
    * Direct Dining Checkout & Room Deposit PaymentIntents (`app/api/payments/intent/route.ts` + `app/api/payments/webhook/route.ts` via `stripe@^23.2.0`) with authoritative server-side catalog pricing.
    * Promo Codes, Seasonal Packages & Gift Vouchers (`features/offers/OffersLoyaltyExperience.tsx`).
    * Multi-Tenant SaaS License Entitlement Scaffolding (`commercial/license-verifier.mjs`, `shared/lib/ip-protection.ts`).

---

## 2. Phase 2 Quality Audit & Pass/Fail Verification Report

| Audit Category | Tools / Method Used | Result | Findings & Concrete Evidence |
| :--- | :--- | :---: | :--- |
| **TypeScript Strictness** | `npx tsc --noEmit` | **PASS** | 0 errors across `app/`, `features/`, `widgets/`, `shared/`, `hooks/`, `lib/`, `tests/`. |
| **ESLint & Firestore Rules** | `npm run lint` + `npx eslint firestore.rules` | **PASS** | 0 errors with `@firebase/eslint-plugin-security-rules` and `eslint-config-next`. |
| **Unit, RBAC, Security & Policy Tests** | `npx tsx --test` (4 test files, 27 assertions) | **PASS** | All 27 specs pass (`hospitality-platform`, `firestore-rules-spec`, `security-compliance`, `permissible-use`). |
| **Secrets & Personal Data Scan** | `node scripts/scan-secrets.mjs` | **PASS** | 0 leaked API keys, private keys, `.env` files, or personal email residues across workspace & `/WEBSITE-SALE-PACKAGE`. |
| **Production Next.js Build** | `npm run build` (`output: 'standalone'`) | **PASS** | Compiles clean standalone server bundle cleanly without ignoring TS/ESLint errors. |
| **Desktop & Mobile Responsiveness** | Playwright Chromium (`1440x900` & `390x844`) across 13 routes | **PASS** | `overflowX: false` across all routes; 0 uncaught runtime `pageerror`s; 0 `img` elements missing `alt`. |
| **SEO & Crawler Hygiene** | `curl /robots.txt`, `/sitemap.xml`, SSR metadata check | **PASS (After Fix)** | Added `app/robots.ts`; updated `app/sitemap.ts` to exclude `/admin` & `/account` and include `/buy`; resolved dynamic `APP_URL` in `JsonLd.tsx`. |
| **Accessibility Landmarks** | DOM H1 & ARIA snapshot checks | **PASS (After Fix)** | Fixed missing `<h1>` landmark on `/admin` (`AdminConsoleWorkspace.tsx:88`); skip-link, labels, and `aria-expanded` menus verified. |
| **Dependency Vulnerabilities** | `bun audit --json` (`security/DEPENDENCY_AUDIT.md`) | **CONDITIONAL / WARN** | **0 Critical**, **19 High**, **9 Moderate**, **1 Low** (transitive `tar`, `postcss`, `glob`, `minimatch`, `@grpc/grpc-js`, largely pulled via `firebase-tools` devDependency). |
| **Live External Readiness** | `GET /api/ready` & Firestore Emulator | **EXTERNAL SETUP REQUIRED** | `/api/ready` returns `503` without live Firestore credentials/network (`stripe: unconfigured`, `resend: unconfigured`); emulator tests require Java + Firebase emulator runtime. |
| **Asset Provenance & License Audit** | `legal/THIRD_PARTY_NOTICES.md`, `ip-evidence/ASSET_PROVENANCE.md` | **DISCLOSURE REQUIRED** | 15 raster/icon files flagged `UNVERIFIED` pending owner creation receipts; transitive `valid-url` (`UNKNOWN`) and optional `@img/sharp-libvips-linux-x64` (`LGPL-3.0-or-later`) disclosed. |

---

## 3. Defects Fixed in Phase 2 (Change Log)

1. **`app/robots.ts` (Created):** Added dynamic `robots.txt` disallowing `/admin`, `/account`, and `/api/` while referencing `${APP_URL}/sitemap.xml`.
2. **`app/sitemap.ts` (Updated):** Excluded private portals (`/admin`, `/account`), added `/buy`, and replaced static `'2026-12-01'` date / `'http://localhost:3000'` default with `APP_URL || NEXT_PUBLIC_APP_URL` and dynamic timestamp.
3. **`shared/seo/JsonLd.tsx` (Updated):** Resolved `@id` base domain from `APP_URL` / `NEXT_PUBLIC_APP_URL` with clean fallback.
4. **`widgets/admin/AdminConsoleWorkspace.tsx` (Updated):** Promoted `"Operations Console"` sidebar title (`<p>` → `<h1>`) so `/admin` satisfies single-`<h1>` accessibility structure.
5. **`shared/lib/ip-protection.ts`, `app/layout.tsx`, `widgets/shell/GlobalShell.tsx`, `features/legal/LegalLicensingExperience.tsx` (Updated):** Added `getPublicLicensingDisplay()` so SSR `<meta>` tags, footer copyright notices, and `/legal` render clean commercial display values instead of raw `[OWNER_LEGAL_NAME]` / `[YEAR]` bracket placeholders while preserving `PROPRIETARY_METADATA` unit-test expectations; fixed stale doc references (`legal/THIRD_PARTY_NOTICES.md`, `ip-evidence/IP_INVENTORY.md`, `security/SECURITY_POLICY.md`) and accurate transitive license disclosures on `/legal`.
6. **`.env.example`, `shared/config/env.ts`, `shared/firebase/client.ts`, `shared/firebase/admin-auth.ts`, `shared/firebase/firestore-rest.ts`, `firebase-applet-config.example.json` (Updated/Created):** Removed hardcoded seller project ID from `.env.example` and `shared/config/env.ts`; added env-var override priority (`NEXT_PUBLIC_FIREBASE_*` / `FIREBASE_PROJECT_ID` / `FIRESTORE_DATABASE_ID`) cleanly ahead of `firebase-applet-config.json`.
7. **`Dockerfile`, `package.json`, `vercel.json`, `netlify.toml`, `tsconfig.json`, `eslint.config.mjs` (Updated):** Fixed `Dockerfile` so clean builds do not crash on missing `package-lock.json`; completed `package.json#files` manifest (`tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `firebase*`, `docs/**`, `scripts/**`, `tests/**`, `Dockerfile`, `.env.example`); aligned CSP & Permissions-Policy headers across `vercel.json` and `netlify.toml`; excluded `WEBSITE-SALE-PACKAGE` from root `tsc`/`eslint`/permissible-use duplicate-file checks while keeping `scan-secrets.mjs` active on the export package.
8. **`app/buy/page.tsx` & `features/sale/BuyAcquisitionExperience.tsx` (Created):** Built standalone `/buy` acquisition & due-diligence showcase page with live route links and real captured screenshots.
