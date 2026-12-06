# 02 — Complete Verified Feature Inventory

Every feature listed below is verified directly against source files in `app/`, `features/`, `widgets/`, and `shared/`.

## 1. Public Hospitality Storefront (9 Public Routes)

| Route | Component Module | Verified Implemented Capabilities |
| :--- | :--- | :--- |
| `/` | `widgets/home/PublicHomeExperience.tsx` | Architectural split hero, open/closed live hours status per branch, 4-column quick-availability search bar (stay vs table), featured suites, signature dishes, concierge story, guest review proof. |
| `/menu` | `features/dining/DiningMenuExperience.tsx` | Culinary catalog filtered by meal period, category, dietary tags (`vegan`, `vegetarian`, `gluten_free`, `dairy_free`, `halal`, `nut_free`), allergen badges, dish variants/modifiers customization, favorites, QR table menu generator, print-friendly menu view, add-to-bag integration. |
| `/reservations` | `features/reservations/TableReservationExperience.tsx` | Interactive SVG dining floor plan with salon zones & table selection, date/party/time-slot picker, waitlist mode toggle, `.ics` calendar file generator (`buildReservationIcs`), authenticated persistence via `/api/reservations`. |
| `/rooms` | `features/rooms/RoomsBookingExperience.tsx` | Date-range availability checker (`hasBookingOverlap`), suite categories, rate-plan comparison (`rp-flex`, etc.), extras selection, 360° panoramic tour preview & floor-plan inspection modal, stay checkout intent, confirmation code lookup. |
| `/services` | `features/services/HotelServicesExperience.tsx` | Thermal spa ritual catalog, meeting & event halls capacity matrix (`Grand Salon`, `Conservatory`, `Boardroom`), transfer & room-service highlights, verified concierge request form backed by `/api/inquiries`. |
| `/offers` | `features/offers/OffersLoyaltyExperience.tsx` | Active promotional offer cards (`evaluateOfferDiscount`), custom stay/dining bundle quote builder, digital gift-voucher designer, loyalty tier overview, referral & inquiry persistence via `/api/offers` and `/api/inquiries`. |
| `/about` | `features/content/AboutTrustExperience.tsx` | Brand heritage timeline, culinary team & provenance notes, awards/sustainability, interactive FAQ accordion, career brigade application form (`/api/inquiries`), newsletter subscription, published guest review histogram & submission form. |
| `/events` | `features/location/EventsLocationExperience.tsx` | Upcoming seasonal events & salons, verified RSVP ticketing form (`/api/inquiries`), multi-branch directory. |
| `/location` | `features/location/EventsLocationExperience.tsx` & `LiveChatWidget.tsx` | Paris / Geneva / Milan branch selector, operating hours breakdown, concierge messaging widget (`/api/inquiries`). |
| `/legal` | `features/legal/LegalLicensingExperience.tsx` | Proprietary ownership summary, live `/api/ready?telemetry=1` fingerprint & gateway status readout, third-party component attributions, security/abuse disclosure channel. |
| `/buy` | `features/sale/BuyAcquisitionExperience.tsx` | Standalone M&A acquisition dossier displaying verified deliverables, live route previews, captured screenshots, architecture layers, escrow flow, valuation, FAQ, and inquiry brief builder. |

## 2. Global Shell, Multi-Tenancy, Cart & Internationalization
* **Multi-Branch & Mode Switching (`shared/config/tenants.ts`, `widgets/shell/GlobalShell.tsx`):** Runtime switcher between **Paris**, **Geneva**, and **Milan** branches and **Combined**, **Restaurant-Only**, and **Hotel-Only** views.
* **Multi-Locale + Full RTL (`shared/i18n/dictionaries.ts`, `I18nProvider.tsx`):** English (`en`), French (`fr`), and Arabic (`ar` with automatic `dir="rtl"` document layout switching), plus currency formatting across `USD`, `EUR`, `GBP`, `CHF`, and `AED`.
* **Light/Dark Design System (`shared/theme/ThemeProvider.tsx`, `tokens.ts`):** Runtime CSS custom properties editable via `/admin` Theme Studio.
* **Dining Bag & Checkout (`features/ordering/CartCheckoutDrawer.tsx`, `shared/api/dal/CartProvider.tsx`):** Persistent slide-over dining cart calculating promo discounts, VAT, service charge, tip, split-bill per guest, and calling `/api/payments/intent` + `/api/orders`.
* **Command Palette & PWA (`widgets/shell/CommandPalette.tsx`, `shared/pwa/PwaSupport.tsx`, `app/manifest.ts`, `public/sw.js`):** Keyboard quick navigation, offline queue resilience (`OfflineMutationQueue`), and service worker caching.

## 3. Authenticated Guest Portal (`/account`)
* **Module:** `features/account/AccountPortal.tsx`, `shared/api/auth/AuthProvider.tsx`
* **Capabilities:**
  * Email/Password sign-up & sign-in, email verification resend, password reset (`sendPasswordResetEmail`), and Google OAuth (`signInWithPopup`).
  * Active MFA factor inspection (`multiFactor(firebaseUser)`), consent preference controls, order/reservation/stay booking history scoped strictly to `ownerUid`.
  * **GDPR Compliance (`app/api/gdpr/route.ts`):** Self-service JSON data export and verified account erasure request submission.

## 4. Enterprise Operations Console (`/admin`)
* **Module:** `widgets/admin/AdminConsoleWorkspace.tsx` + 4 panels under `features/admin/`
* **First-Run Security:** Atomic one-time `tenant_owner` initialization (`POST /api/admin/bootstrap`) protected by `ADMIN_BOOTSTRAP_SECRET` (`timingSafeMatch`) and `/system/bootstrap` creation lock.
* **Operational Modules:**
  * `ConsoleOverviewAndAnalytics.tsx`: Live order/booking/reservation KPI aggregation and operational audit log viewer.
  * `RestaurantOperationsPanel.tsx`: Menu item manager, Order Kanban / Kitchen Display System (KDS) status transitions, POS quick-order builder, dining table floor status.
  * `HotelOperationsPanel.tsx`: Room Rack occupancy matrix, housekeeping status updates, rate/channel manager, guest folio / CRM inspection.
  * `GrowthAndPlatformPanel.tsx`: Runtime Theme & White-Label Token Studio, 14-Role RBAC permission matrix editor, promo/review moderation, DAL adapter health & contract test runner, one-click initial catalog seeder (`seedTemplateCatalogToFirestore`).
