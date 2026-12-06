# Screenshot Checklist & Video Walkthrough Script (2–5 Minutes)

## 1. Verified Screenshot Checklist (Live Routes)

| # | Route | Viewport | Expected Visual State | Output Filename |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `/` | Desktop (`1440x900`) | Editorial split hero, branch/mode/currency/RTL bar, dining/hotel overview | `WEBSITE-SALE-PACKAGE/10-Assets/screenshots/01-home-desktop.png` |
| 2 | `/reservations` | Desktop (`1440x900`) | Interactive SVG dining floor map, zone pins, time-slot selector | `WEBSITE-SALE-PACKAGE/10-Assets/screenshots/02-reservations-desktop.png` |
| 3 | `/admin` | Desktop (`1440x900`) | Operations Console access gate (`tenant_owner` bootstrap protection) | `WEBSITE-SALE-PACKAGE/10-Assets/screenshots/03-admin-desktop.png` |
| 4 | `/legal` | Desktop (`1440x900`) | Build fingerprint telemetry, license gate status, third-party disclosures | `WEBSITE-SALE-PACKAGE/10-Assets/screenshots/04-legal-desktop.png` |
| 5 | `/menu` | Desktop (`1440x900`) | Culinary catalog filters, allergen tags, QR code sheet, cart trigger | `WEBSITE-SALE-PACKAGE/10-Assets/screenshots/05-menu-desktop.png` |
| 6 | `/rooms` | Desktop (`1440x900`) | Suites catalog, occupancy filter, booking confirmation lookup | `WEBSITE-SALE-PACKAGE/10-Assets/screenshots/06-rooms-desktop.png` |
| 7 | `/` | Mobile (`390x844`) | Responsive mobile hero, sticky navigation bar, zero horizontal overflow | `WEBSITE-SALE-PACKAGE/10-Assets/screenshots/07-home-mobile.png` |
| 8 | `/demo` | Desktop / Tablet (`1440x900` / `768x1024`) | Credential-free read-only sandbox tabs (Menu, Tables, Suites, KDS) | Optional capture before listing publish |
| 9 | `/buy` | Desktop (`1440x900`) | Full asset acquisition showcase, replacement-cost valuation, CTA | Optional capture before listing publish |

---

## 2. Narrated Video Walkthrough Script (~3m 45s)

* **Setup Before Recording:** Ensure browser runs at `1440x900`, zoom `100%`, zero personal email or API key tabs visible. Load `/buy` in Tab 1 and `/demo` in Tab 2.

### Scene 1 — Opening & Honest Positioning (`0:00 – 0:40`)
> *"Welcome to the technical walkthrough for Maison Valmont v2.0.0 — a full-stack multi-tenant hospitality operations and booking platform built on Next.js 15, React 19, TypeScript, Firebase Auth & Firestore, and Stripe. This is a Ready-to-Launch, pre-revenue software codebase transfer valued strictly on engineering replacement cost with zero fabricated traffic or revenue claims."*

### Scene 2 — Storefront, Localization & Booking UX (`0:40 – 1:45`)
> *(Switch to `/` → `/menu` → `/reservations` → `/rooms`)*
> *"On the guest storefront, switch seamlessly between Paris, Geneva, and Milan properties, toggle Combined vs. Dining-Only or Hotel-Only mode, switch English, French, or right-to-left Arabic, and preview live multi-currency pricing. On `/menu`, guests filter by allergens and dietary tags, scan QR tables, and open the checkout drawer backed by server-side pricing validation. Over on `/reservations`, tables render on an interactive SVG floor map with `.ics` calendar export, while `/rooms` handles suite comparisons and booking confirmation lookups."*

### Scene 3 — Credential-Free Read-Only Sandbox (`1:45 – 2:20`)
> *(Open `/demo`)*
> *"Prospective buyers can verify the domain model immediately at `/demo` — a strict read-only sandbox marked `noindex` that renders seeded menu items, dining zones, suites, kitchen tickets, and promo codes without needing live Firebase or Stripe keys."*

### Scene 4 — Security Architecture, Admin Bootstrap & Legal Hygiene (`2:20 – 3:10`)
> *(Show `/admin`, `/legal`, and editor overview of `firestore.rules` + `app/api/payments/intent`)*
> *"Under the hood, every order and stay intent computes authoritative totals on the server via `/api/payments/intent`, verifies Stripe webhook signatures, enforces 997 lines of ESLint-validated default-deny Firestore security rules, and locks the Operations Console behind an atomic one-time `tenant_owner` secret claim (`POST /api/admin/bootstrap`). The repository ships with 27 passing automated tests, CycloneDX SBOM tracking, SHA-256 release manifests, and zero hardcoded secrets."*

### Scene 5 — Clean Transfer & Support Closing (`3:10 – 3:45`)
> *(Return to `/buy`)*
> *"Closing runs securely through Escrow.com or Flippa Escrow with a full clean-environment verification period, fresh Firebase/Stripe setup documentation, and 14 days of technical handover Q&A. Visit `/buy` or message through the listing to request the `/WEBSITE-SALE-PACKAGE` and escrow agreement."*
