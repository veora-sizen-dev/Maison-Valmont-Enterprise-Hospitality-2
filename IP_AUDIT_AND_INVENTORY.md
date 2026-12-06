# Intellectual Property Audit & Asset Inventory — [PRODUCT_NAME]

**Audit Date:** 2026-12-02  
**Owner:** [OWNER_LEGAL_NAME]  
**Product Type:** Commercial Multi-Tenant Enterprise Hospitality SaaS Platform (Next.js 15 + React 19 + TypeScript + Firebase Firestore/Auth + Stripe)

---

## 1. Third-Party Dependency License Audit Results

All direct `dependencies` and `devDependencies` in `package.json`, plus transitive packages in `node_modules/`, were inspected for copyleft (GPL/AGPL/SSPL) or non-commercial (CC-NC) restrictions.

### Direct Dependencies (`package.json`) — 0 Flagged
| Package | Installed Version | Verified License | Commercial Status |
| :--- | :--- | :--- | :--- |
| `next` | 15.5.29 | MIT | Safe for commercial SaaS |
| `react` / `react-dom` | 19.3.1 | MIT | Safe for commercial SaaS |
| `typescript` | 5.9.3 | Apache-2.0 | Safe for commercial SaaS |
| `firebase` | 13.4.0 | Apache-2.0 | Safe for commercial SaaS |
| `firebase-admin` | 14.5.1 | Apache-2.0 | Safe for commercial SaaS |
| `@google/genai` | 2.32.0 | Apache-2.0 | Safe for commercial SaaS |
| `stripe` | 23.2.0 | MIT | Safe for commercial SaaS |
| `zod` | 4.6.7 | MIT | Safe for commercial SaaS |
| `motion` | 12.43.0 | MIT | Safe for commercial SaaS |
| `lucide-react` | 0.553.0 | ISC | Safe for commercial SaaS |
| `@hookform/resolvers` | 5.9.2 | MIT | Safe for commercial SaaS |
| `class-variance-authority` | 0.7.1 | Apache-2.0 | Safe for commercial SaaS |
| `clsx`, `tailwind-merge`, `autoprefixer`, `postcss`, `tsx` | Latest | MIT | Safe for commercial SaaS |
| `@firebase/eslint-plugin-security-rules`, `@firebase/rules-unit-testing` | Latest | Apache-2.0 | Safe for commercial SaaS |

### Direct DevDependencies (`package.json`) — 0 Flagged
- `tailwindcss` (4.1.11), `@tailwindcss/postcss` (4.1.11), `@tailwindcss/typography` (0.5.20), `tw-animate-css` (1.4.0), `eslint` (9.39.1), `eslint-config-next` (16.0.8), `firebase-tools` (15.37.0), `@types/*` — **All MIT**.

### Transitive Package Audit
- **Strong Copyleft (GPL / AGPL / SSPL) & Non-Commercial (CC-NC):** **0 packages found**.
- **Weak Copyleft Transitive Note:** Next.js pulls `@img/sharp-libvips-linux-x64@1.3.5` (`LGPL-3.0-or-later`) as an optional prebuilt dynamic native library for server-side image optimization (`sharp`). Because it is a dynamically linked/runtime-invoked library without modification or static compilation into proprietary modules, it does **not** trigger source disclosure of `[PRODUCT_NAME]`, and notice is preserved in [NOTICE](./NOTICE). If deploying inside strict LGPL-free appliances, configure a dedicated CDN/Cloudinary image loader in `next.config.ts`.

---

## 2. Fonts & Typography Audit — 0 Flagged
| Font Family | Loader | License | Commercial Status |
| :--- | :--- | :--- | :--- |
| Cormorant Garamond | `next/font/google` (`app/layout.tsx`) | SIL OFL-1.1 | Permissive commercial embedding allowed (no font resale standalone) |
| Plus Jakarta Sans | `next/font/google` (`app/layout.tsx`) | SIL OFL-1.1 | Permissive commercial embedding allowed |
| JetBrains Mono | `next/font/google` (`app/layout.tsx`) | SIL OFL-1.1 | Permissive commercial embedding allowed |

---

## 3. Images & Binary Media Inventory — Owner-Authored / Bespoke
All raster and vector icons reside locally under `public/`:
- **Icons / App Badges:** `public/icon.svg`, `public/apple-touch-icon.png`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`
- **Hospitality Photography (`public/images/`):**
  `chef-portrait.jpg`, `cocktail-sommelier.jpg`, `dining-signature.jpg`, `dish-celeriac.jpg`, `dish-dessert.jpg`, `dish-turbot.jpg`, `hero-grand-hotel.jpg`, `spa-thermal.jpg`, `suite-courtyard.jpg`, `suite-penthouse.jpg`
- **External Demo Placeholder URLs:** Zero stock/CC-NC third-party images embedded in runtime defaults; `next.config.ts` permits `picsum.photos` strictly as an optional remotePattern if tenant admins enter external demo URLs.

---

## 4. Owner-Authored Intellectual Property Modules
- **Application Routes (`app/`):** Storefront, `/menu`, `/rooms`, `/reservations`, `/services`, `/offers`, `/events`, `/location`, `/about`, `/legal`, `/account`, `/admin`, plus all Next.js server routes under `app/api/*` (`/ready`, `/health`, `/auth/verify`, `/admin/bootstrap`, `/orders`, `/orders/[id]`, `/bookings`, `/bookings/[id]`, `/reservations`, `/reservations/[id]`, `/menu`, `/rooms`, `/offers`, `/gdpr`, `/inquiries`, `/payments/intent`, `/payments/refund`, `/payments/webhook`).
- **Feature Modules (`features/`) & UI Shell (`widgets/`):** Ordering & checkout drawer, room booking engine, interactive SVG table floor map, thermal spa & concierge forms, loyalty & gift card studio, commercial legal portal, account portal, and 14-role enterprise admin console.
- **Core Infrastructure (`shared/`):** DAL & external adapters (`firebase-adapter.ts`, `mock-adapter.ts`, `external-adapters.ts`), REST Firestore bridge (`firestore-rest.ts`), server-authoritative RBAC (`rbac.ts`), cryptographic IP protection & license verifier (`ip-protection.ts`), request origin/rate-limit security, Zod payload schemas, i18n dictionaries, and runtime theme system.
- **Database & Contracts:** `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `firebase-blueprint.json`, `contracts/openapi.yaml`, `contracts/database-blueprint.sql`, `contracts/schema.graphql`.
- **Verification & Governance:** `tests/*`, `scripts/apply-copyright-headers.mjs`, `scripts/generate-evidence-log.mjs`, `LICENSE`, `TERMS_OF_COMMERCIAL_USE.md`, `COPYRIGHT_NOTICE.md`, `NOTICE`, `TRADEMARK_NOTICE.md`, `SECURITY.md`, `ABUSE_REPORTING.md`, `DMCA_TAKEDOWN_TEMPLATE.md`, `REGISTRATION_GUIDE.md`.
