# 03 — Technology Stack & Build Configuration

## 1. Core Dependencies (Verified from `package.json` & Installed Tree)

### Runtime Dependencies (`package.json` → `dependencies`)
| Package | Declared Version | Role |
| :--- | :--- | :--- |
| `next` | `^15.4.9` (`15.5.29` installed) | App Router SSR/RSC framework, API route handlers, standalone output |
| `react` / `react-dom` | `^19.2.1` (`19.3.1` installed) | UI runtime |
| `firebase` | `^13.4.0` | Client Authentication (Email/Password, Google OAuth) & Cloud Firestore SDK |
| `firebase-admin` | `^14.5.1` | Server-side Firebase ID token verification (`verifyIdToken`) |
| `stripe` | `^23.2.0` | Server-side `PaymentIntent` creation, retrieval, and webhook signature verification |
| `zod` | `^4.6.7` | Runtime payload validation across API routes, env schema, and domain entities |
| `@google/genai` | `^2.4.0` | Server-side Gemini SDK dependency declared in manifest & safety config |
| `lucide-react` | `^0.553.0` | UI icon system |
| `motion` | `^12.23.24` | Declarative React animations |
| `clsx` & `tailwind-merge` & `class-variance-authority` | `^2.1.1` / `^3.3.1` / `^0.7.1` | Conditional styling and variant composition |
| `@hookform/resolvers` | `^5.2.1` | Form validation resolver integration |
| `tsx` | `^4.23.15` | TypeScript test runner (`npx tsx --test`) |
| `@firebase/eslint-plugin-security-rules` & `@firebase/rules-unit-testing` | `^0.0.2` / `^6.0.0` | Static Firestore rules linting & emulator rule tests |

### Development Dependencies (`package.json` → `devDependencies`)
* `typescript` (`5.9.3` with `"strict": true` in `tsconfig.json`)
* `tailwindcss` (`4.1.11`), `@tailwindcss/postcss` (`4.1.11`), `@tailwindcss/typography` (`^0.5.19`), `tw-animate-css` (`^1.4.0`)
* `eslint` (`9.39.1`), `eslint-config-next` (`16.0.8`)
* `@types/node` (`^20`), `@types/react` (`^19`), `@types/react-dom` (`^19`)
* `firebase-tools` (`^15.0.0`)

## 2. Backend API Endpoints (`app/api/*` — 14 Route Groups)
* `GET /api/health` — Service health, build fingerprint, Firestore REST ping, Stripe/Resend readiness flags.
* `GET /api/ready` — Production readiness probe (`503` if Firestore unreachable or enforced license/policy gate invalid; `?telemetry=1` returns diagnostic JSON).
* `GET /api/menu`, `POST /api/menu` — Menu catalog listing and verified-admin creation.
* `GET /api/rooms`, `POST /api/rooms` — Suite catalog listing and verified-admin creation.
* `GET /api/offers`, `POST /api/offers` — Promotional offers listing and management.
* `GET /api/orders`, `POST /api/orders` — Authenticated user/staff order reads & server-priced order creation.
* `GET /api/reservations`, `POST /api/reservations` — Table reservation reads & verified creation.
* `GET /api/bookings`, `POST /api/bookings` — Room stay booking reads & verified creation.
* `POST /api/inquiries` — Rate-limited, origin-checked concierge, career, event RSVP, and contact submissions.
* `POST /api/payments/intent`, `GET /api/payments/intent` — Authoritative server-calculated Stripe `PaymentIntent` creation and retrieval.
* `POST /api/payments/webhook` — Stripe webhook signature verification & idempotent `webhook_events` recording.
* `GET /api/admin/bootstrap`, `POST /api/admin/bootstrap` — Atomic one-time `tenant_owner` initialization (`ADMIN_BOOTSTRAP_SECRET` + `/system/bootstrap`).
* `GET /api/gdpr`, `POST /api/gdpr` — Authenticated guest JSON export and erasure request logging.
* `POST /api/telemetry` — RUM Web Vitals intake endpoint.
* `GET /api/auth/...` — Session/auth support route group under `app/api/auth/`.

## 3. Configuration, Contracts & CI/CD
* **Build Hardening (`next.config.ts`):** `reactStrictMode: true`, `productionBrowserSourceMaps: false`, `output: 'standalone'`, `eslint.ignoreDuringBuilds: false`, `typescript.ignoreBuildErrors: false`, and strict HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`).
* **Interface Contracts (`/contracts`):**
  * `contracts/database-blueprint.sql` (204 lines — PostgreSQL relational reference DDL)
  * `contracts/erd.md` (31 lines — Entity relationship overview)
  * `contracts/openapi.yaml` (242 lines — REST OpenAPI 3 specification)
  * `contracts/graphql-schema.graphql` (90 lines — GraphQL SDL)
  * `firebase-blueprint.json` (31 Firestore entity/collection JSON Schemas)
* **CI Pipeline (`.github/workflows/ci.yml`):** Runs `bun install --frozen-lockfile`, `npm run lint`, `npx tsc --noEmit`, `scan-secrets.mjs`, `scan-permissible-use.mjs`, all 4 `node:test` suites, Firestore emulator rules test, and `npm run build`.
