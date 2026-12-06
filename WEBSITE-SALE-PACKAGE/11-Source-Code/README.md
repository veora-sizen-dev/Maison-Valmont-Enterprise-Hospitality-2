# [PRODUCT_NAME] — Maison Valmont Enterprise Hospitality SaaS

**Commercial Product Notice:** `[PRODUCT_NAME]` (bundled with the **Maison Valmont** enterprise hospitality design and configuration template) is proprietary commercial software owned exclusively by **[OWNER_LEGAL_NAME]** (© [YEAR]). It is **not** free open-source software and is **not** licensed for personal redistribution or unlicensed resale. See [LICENSE](./LICENSE) and [TERMS_OF_COMMERCIAL_USE.md](./TERMS_OF_COMMERCIAL_USE.md) for governing terms.

A production-grade, multi-tenant, multi-branch SaaS platform for boutique luxury hotels and fine-dining groups built with Next.js App Router (`15.5+`), React `19`, strict TypeScript, Feature-Sliced Architecture, Tailwind CSS v4, Zod payload validation, Firebase Authentication & Cloud Firestore (hardened with granular RBAC rules), and server-side Stripe Payments.

## Commercial Licensing & Ownership

- **Product Type:** Commercial Multi-Tenant Hospitality & Gastronomy SaaS Platform (Web & PWA)
- **Owner:** `[OWNER_LEGAL_NAME]`
- **License:** Proprietary — `SEE LICENSE IN LICENSE` (see `COPYRIGHT_NOTICE.md`, `TRADEMARK_NOTICE.md`, and `/legal`)
- **Permissible-Use (Halal-Only) Policy:** Restricted strictly by purpose of use (never by person identity, religion, or nationality) to lawful, ethical operations consistent with Islamic principles. Prohibited categories (gambling/chance, intoxicants/illicit drugs, pornography/obscenity, interest/`riba`/speculation, fraud/scams, hate/violence, privacy/rights violations, prohibited goods/services), flow-down duties, compliance verification, and revocation-without-refund remedies are defined in [`legal/PERMISSIBLE_USE_POLICY.md`](./legal/PERMISSIBLE_USE_POLICY.md) and [`legal/permissible-use.json`](./legal/permissible-use.json) *(Template — requires scholarly and legal review; no certification or fatwa claimed)*.
- **Third-Party Components:** Permissive commercial-compatible OSS & SIL OFL-1.1 fonts only (full attribution in `NOTICE` and `IP_AUDIT_AND_INVENTORY.md`)
- **Security & Abuse Contact:** `[CONTACT_EMAIL]` (see `SECURITY.md`, `ABUSE_REPORTING.md`, and `legal/CONTENT_MODERATION_POLICY.md`)

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Configure Firebase (`NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `FIREBASE_PROJECT_ID`), `ADMIN_BOOTSTRAP_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `RESEND_API_KEY` in environment secrets for live production operation. An explicit offline `mock` adapter remains available via `NEXT_PUBLIC_DATA_ADAPTER="mock"` for isolated UI development.

## Platform Modes & Multi-Tenancy

Switch between **Combined (Hotel + Restaurant)**, **Restaurant-Only**, and **Hotel-Only** modes, as well as branches (**Paris Flagship**, **Geneva Lakefront**, **Milan Brera**), from the top utility switcher or `shared/config/tenants.ts`.

## Key Routes

- `/` — Public hospitality showcase, quick-booking & dining entry, featured rooms, signature plates, offers, and guest trust proof
- `/menu` — Full culinary menu, dietary/allergen filters, wine pairings, dish customization, QR menu generator, printable view, cart & checkout
- `/reservations` — Table reservation engine, interactive SVG floor-map seating selector, waitlist, `.ics` export
- `/rooms` — Rooms & suites catalog, 360° panoramic tour, floor-plan viewer, rate-plan comparison, extras, stay checkout, booking lookup
- `/services` — Thermal spa, concierge, meeting & event halls with capacity charts, airport transfer, room service
- `/offers` — Seasonal packages, bundle builder, gift-card designer, loyalty tiers, referral program
- `/about` — Brand story timeline, chef & culinary provenance, awards, sustainability, careers, press kit, and commercial licensing summary
- `/events` & `/location` — Multi-branch interactive locator, live open/closed hours, events & ticketing, live concierge desk
- `/legal` — Commercial licensing terms, copyright ownership, third-party attributions, security disclosure contact, and build fingerprint readout
- `/account` — Guest portal backed by Firebase Authentication (Email/Password + verification + reset, Google OAuth, MFA inspection), GDPR data export/erasure (`/api/gdpr`), order & stay history
- `/admin` — Enterprise operations console guarded by one-time secret-verified tenant-owner bootstrap (`/api/admin/bootstrap`) and 14-role RBAC: KPI analytics, Menu Manager, Order Kanban & KDS, POS Quick-Order, Room Rack, Housekeeping, Rate & Channel Manager, Guest CRM, Runtime Theme & White-Label Editor, and Backend Adapter Studio

## Testing & Verification

```bash
npx --yes tsx --test tests/hospitality-platform.test.ts tests/firestore-rules-spec.test.ts
npx eslint firestore.rules
npm run lint
npm run build
```
