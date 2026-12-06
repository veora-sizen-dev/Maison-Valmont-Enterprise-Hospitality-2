# Replacement-Cost Valuation & Pricing Strategy

**Asset:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0`, `Ready-to-Launch`)

---

## 1. Engineering Replacement-Cost Breakdown

Benchmarked conservatively at **$95–$125/hr** senior full-stack engineering rates across components verified directly inside the repository:

| Component | Verified Codebase Scope | Est. Hours | Replacement Cost |
| :--- | :--- | ---: | ---: |
| **UI/UX & Design System** | Responsive Tailwind v4 tokens, light/dark modes, EN/FR/AR RTL i18n, multi-currency formatting (`app/globals.css`, `shared/i18n/`, `shared/theme/`) | 35–45 hrs | **$3,500 – $4,500** |
| **Frontend Application** | 14 App Router pages (`/`, `/menu`, `/reservations` SVG map, `/rooms` 360° view, `/services`, `/offers`, `/about`, `/events`, `/location`, `/account`, `/admin` KDS/POS/Room Rack, `/legal`, `/buy`, `/demo`) | 95–120 hrs | **$9,500 – $12,000** |
| **Backend APIs** | 14 Next.js API route groups (`orders`, `reservations`, `bookings`, `menus`, `rooms`, `offers`, `inquiries`, `gdpr`, `payments/*`, `admin/*`, `health`, `ready`, `telemetry`, `license/verify`) with origin checks & rate limiting | 45–60 hrs | **$4,500 – $6,000** |
| **Database & Contracts** | 997-line `firestore.rules`, `firestore.indexes.json`, `contracts/database-blueprint.sql`, `contracts/erd.md`, `contracts/openapi.yaml`, `contracts/graphql-schema.graphql` | 35–45 hrs | **$3,800 – $4,800** |
| **Authentication & RBAC** | Firebase Email/Password + Verification + Reset + Google OAuth, atomic one-time `tenant_owner` bootstrap, 14-role RBAC matrix, GDPR export/erasure | 25–35 hrs | **$2,800 – $3,800** |
| **External Service APIs** | Authoritative Stripe `PaymentIntent` calculation + HMAC webhooks, optional Resend email & `@google/genai` server hooks | 20–28 hrs | **$2,200 – $3,000** |
| **Testing & Compliance Tooling** | 27 passing `node:test` specs, secret scanner, dependency SBOM, SHA-256 release manifests, GitHub CI | 18–24 hrs | **$2,000 – $2,700** |
| **Documentation & Deployment** | `README.md`, `ARCHITECTURE.md`, `INTEGRATION.md`, `docs/RUNBOOKS.md`, `docs/sale-package/*`, `/WEBSITE-SALE-PACKAGE`, `Dockerfile`, `vercel.json`, `netlify.toml` | 15–20 hrs | **$1,500 – $2,200** |
| **Branding & Runtime Studio** | Maison Valmont brand identity system, branch theme presets, interactive Theme Studio controls | 8–12 hrs | **$800 – $1,200** |
| **Gross Engineering Replacement Cost** | — | **296–389 hrs** | **$30,600 – $40,200** |

---

## 2. Real-World Commercial Adjustments

| Adjustment Category | Verified Status in Repo | Value Added |
| :--- | :--- | ---: |
| Domain Authority | Showcase domain references only | **$0** |
| Brand Equity / Awareness | Pre-launch concept brand | **$0** |
| Historical Traffic | No data available (`0` verified analytics) | **$0** |
| Active Users / Tenants | `0` registered live accounts | **$0** |
| Organic SEO Rankings | Pre-launch baseline | **$0** |
| Historical MRR / Profit | No data available (`$0`) | **$0** |
| Pre-Revenue Discount | Accounts for buyer cloud credentialing & stock media replacement (`UNVERIFIED` images) | **-$12,100 to -$21,700** |

---

## 3. Recommended Pricing Position

* **Asking Price:** **$18,500 USD**
* **Minimum Floor Price:** **$14,000 USD**
* **Suggested Negotiation Language:**
  > *"Valued transparently on verified full-stack engineering replacement cost (~$30,600–$40,200 across 14 routes, 14 API groups, 997-line Firestore security rules, Stripe webhooks, and 14-role RBAC), discounted heavily for pre-revenue transfer at $18,500 asking — **open to reasonable offers** from serious hospitality operators, SaaS builders, or agencies via Escrow."*
