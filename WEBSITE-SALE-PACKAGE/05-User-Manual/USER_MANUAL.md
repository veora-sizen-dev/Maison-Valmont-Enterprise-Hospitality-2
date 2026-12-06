# 05 — User Manual & Phase 5 Demo Materials

## 1. Platform Role Manual

### A. Public Guest Experience (`/`, `/menu`, `/reservations`, `/rooms`, `/services`, `/offers`, `/events`, `/location`)
1. **Top Utility Bar (`GlobalShell.tsx`):** Switch active property (`Paris`, `Geneva`, `Milan`), platform visibility (`Combined`, `Restaurant Only`, `Hotel Only`), UI language (`EN`, `FR`, `AR` with automatic RTL), currency (`USD`, `EUR`, `GBP`, `CHF`, `AED`), and Light/Dark theme.
2. **Dining & Ordering (`/menu`):** Filter dishes by meal period, category, or dietary tag; open a dish detail card to pick portion variants and modifiers; generate a printable menu or QR table menu; add items to the persistent slide-over Dining Bag; proceed to checkout where `/api/payments/intent` verifies catalog totals on the server.
3. **Table Reservations (`/reservations`):** Click tables directly on the interactive SVG floor plan across dining salons, choose party size and time slot, submit reservation (requires verified auth in live `firebase` mode), and export `.ics` calendar invites.
4. **Suites & Stays (`/rooms`):** Filter suites by check-in/check-out dates and guest count, compare flexible/advance rate plans, inspect 360° panoramic preview & architectural floor plans, or look up an existing booking confirmation code.

### B. Guest Account & GDPR Portal (`/account`)
* Register or sign in via Email/Password (with email verification enforcement and password reset) or Google OAuth.
* View personal dining orders, table reservations, and room stays filtered strictly by `ownerUid`.
* Inspect MFA status and active session device, adjust cookie/consent toggles, export personal JSON data (`GET /api/gdpr`), or submit an erasure request (`POST /api/gdpr`).

### C. Staff & Operations Console (`/admin`)
1. **One-Time Workspace Bootstrap:** Before any admin exists (`/system/bootstrap` absent), an email-verified user enters `ADMIN_BOOTSTRAP_SECRET` to claim `tenant_owner`. Subsequent requests return `409 Conflict`.
2. **Analytics & KPIs:** Real-time totals for orders, reservations, room bookings, and audit log stream.
3. **Restaurant & KDS:** Manage menu availability/pricing, move incoming orders through KDS preparation stages, submit POS quick orders, and update floor-map table statuses.
4. **Hotel & Room Rack:** Monitor suite occupancy/housekeeping state, edit daily rates, and inspect guest folios.
5. **White-Label, RBAC & DAL:** Live-preview brand name, primary accent, and preset themes; inspect the 14-role permission matrix (`guest` up to `tenant_owner`); test DAL adapter health; seed sample hospitality data.

---

## 2. Sanitized Demo Materials (Phase 5)

### A. Safe Demo Modes (Zero Real Credentials Required)
* **Live Storefront + Sandbox Mode:** Set `NEXT_PUBLIC_DATA_ADAPTER="mock"` and `NEXT_PUBLIC_APP_ENV="development"` in `.env.local` to preview full seeded suites, menu dishes, dining tables, offers, and reviews (`shared/api/adapters/mock-data.ts`) with **zero Firebase or Stripe keys**.
* **Mock Demo Role Switching:** Inside `/admin` under `mock` mode only, buyers can evaluate role scoping; in live `firebase` mode, all staff access is strictly enforced by Firebase Auth ID tokens + `/admins/{uid}` Firestore documents + `firestore.rules`.
* **Never Ship Real Credentials:** No seeded admin passwords or hardcoded bypass users exist in production code (auto-login demo bypasses were intentionally removed prior to sale).

### B. Captured Screenshot Inventory (`/10-Assets/screenshots/`)
1. `01-home-desktop.png` — Public split architectural hero & quick availability bar (1440×900).
2. `02-reservations-desktop.png` — Interactive SVG dining floor map & reservation panel (1440×900).
3. `03-admin-desktop.png` — Operations Console protected by First-Run Tenant Owner Bootstrap guard (1440×900).
4. `04-legal-desktop.png` — Commercial licensing, live `/api/ready` fingerprint, and BOM disclosure (1440×900).
5. `05-menu-desktop.png` — Culinary menu, dietary/allergen filters, QR & print controls (1440×900).
6. `06-rooms-desktop.png` — Suites & Best-Rate Booking screen with confirmation lookup (1440×900).
7. `07-home-mobile.png` — Responsive mobile layout (390×844) with bottom quick-action bar.

---

## 3. Narrated Walkthrough Video Script (3 min 45 sec)

* **0:00 – 0:25 | Homepage & Multi-Branch Shell (`/`)**
  * *Visual:* Load `/` at 1440px. Toggle Branch (`Paris` → `Geneva`), Platform Mode (`Combined` → `Hotel Only` → `Combined`), Language (`EN` → `AR (RTL)`), and Dark Mode.
  * *Narration:* "Maison Valmont is a full-stack Next.js 15 hospitality platform combining luxury lodging and dining under one codebase, with built-in multi-branch switching, five currencies, dark mode, and full Arabic RTL support."
* **0:25 – 1:10 | Core Guest Journeys (`/menu`, `/reservations`, `/rooms`)**
  * *Visual:* Open `/menu`, toggle dietary filters (`Gluten-Free`), open dish customization, add to Dining Bag. Switch to `/reservations`, select a dining zone/slot, highlight `.ics` export. Open `/rooms` to show rate plans and availability overlap checks.
  * *Narration:* "Guests can filter dishes by allergens, customize variants, add items to a persistent cart, reserve tables on an interactive floor plan, and book suites across multiple rate plans."
* **1:10 – 1:50 | Authentication & GDPR Portal (`/account`)**
  * *Visual:* Navigate to `/account`, show Email/Password, verification, password reset, Google OAuth controls, and the GDPR export/erasure controls (`/api/gdpr`).
  * *Narration:* "Authentication uses real Firebase Auth with email verification enforcement, Google OAuth, and a dedicated GDPR portal backed by server endpoints."
* **1:50 – 2:35 | Database, Security Rules & Monetization (`/admin`, `/api/payments/intent`)**
  * *Visual:* Open `/admin` showing the atomic First-Run Tenant Owner Bootstrap gate, then show `ConsoleOverview`, `RestaurantOperationsPanel` (KDS/POS), `HotelOperationsPanel` (Room Rack), and `Theme Studio` (using `mock` or seeded admin session). Briefly show `app/api/payments/intent/route.ts` and `firestore.rules`.
  * *Narration:* "Staff operations are locked behind an atomic one-time bootstrap secret and a 14-role RBAC matrix backed by 997 lines of Firestore Security Rules. Checkout totals are calculated exclusively server-side against catalog records before generating Stripe PaymentIntents."
* **2:35 – 3:15 | Mobile Responsiveness & Verification Suite**
  * *Visual:* Resize browser to 390×844 showing the mobile drawer and bottom quick navigation bar; run `npm run lint`, `npx tsc --noEmit`, `scan-secrets.mjs`, and `npx tsx --test` in terminal.
  * *Narration:* "Across all routes on mobile and desktop there is zero horizontal overflow, and every build is guarded by TypeScript strict checks, ESLint security rules linting, secret scanning, and 27 automated unit and policy tests."
* **3:15 – 3:45 | Clean Deployment & Handover (`/buy`, `/legal`)**
  * *Visual:* Show `/legal` runtime telemetry (`/api/ready?telemetry=1`) and `/buy` acquisition summary + `Dockerfile` / `.env.example`.
  * *Narration:* "Clean environment setup uses standard `.env.local` variables, a fixed standalone Dockerfile, and full due-diligence documentation inside the Website Sale Package."
