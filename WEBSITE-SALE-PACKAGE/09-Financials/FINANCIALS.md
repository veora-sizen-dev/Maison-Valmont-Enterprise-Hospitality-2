# 09 — Financials, Operating Costs & Monetization Readiness

## 1. Historical Financial Statement (Pre-Revenue Disclosure)

* **Historical Revenue / MRR / ARR:** **No data available** (`$0.00` — pre-revenue code and IP transfer).
* **Active Paying Subscribers / Tenants:** **No data available** (`0` live customers).
* **Live Payment Processor Statements / Tax Filings:** **No data available** (`0` live production charges).

---

## 2. Estimated Monthly Operating Cost (Buyer Post-Launch Baseline)

| Service | Provider Wired in Repo | Sandbox / Free Tier | Typical Early-Production Estimate |
| --- | --- | --- | --- |
| **Web Hosting & SSR** | Vercel, Docker/Cloud Run, or Netlify | `$0/mo` | `$20 – $45/mo` |
| **Auth & Database** | Firebase Authentication + Cloud Firestore | `$0/mo` (Spark) | `$0 – $25/mo` (Blaze) |
| **Payment Processing** | Stripe (`stripe@^23.2.0`) | `$0/mo` fixed | `2.9% + $0.30` per txn |
| **Transactional Email** | Resend (`RESEND_API_KEY`) | `$0/mo` (up to 3k/mo) | `$0 – $20/mo` |
| **Optional AI Integration** | Google Gemini API (`@google/genai`) | Disabled unless keyed | Usage-based (`$0/mo` if unused) |

---

## 3. Built-In Monetization Architecture

1. **Direct Dining & Stay Payments:** Authoritative server pricing (`app/api/payments/intent/route.ts`) + webhook verification (`app/api/payments/webhook/route.ts`).
2. **Promo Codes, Packages & Loyalty:** Implemented in `features/offers/OffersLoyaltyExperience.tsx`.
3. **White-Label Hospitality SaaS Licensing:** Multi-branch architecture, runtime `ThemeStudio`, and offline/CLI license entitlement verification (`commercial/license-verifier.mjs`).
