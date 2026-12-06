# 01 — Asset Overview & Marketplace Classification

## 1. Verified Product Summary

* **Asset Name:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0`)
* **Readiness Label:** **Ready-to-Launch**
  *(Builds cleanly with zero TypeScript/ESLint/Firestore-rule errors, 27 passing automated specs, zero leaked secrets; external Firebase/Stripe/Resend production credentials and commercial replacement of `UNVERIFIED` sample images remain buyer-supplied at deployment.)*
* **Primary Codebase Stack:** Next.js 15 App Router, React 19, TypeScript 5.9, Tailwind CSS v4, Zod 4, Firebase Auth + Cloud Firestore (997-line security rules), Stripe PaymentIntents & Webhooks (`stripe@^23.2.0`), Docker standalone runtime.

---

## 2. Asset Classification

* **Asset Type:** **Full-Stack Web Application with Backend APIs & Multi-Tenant SaaS Architecture** *(not a static HTML site or UI-only template).*
* **Matching Sale Category:** Hospitality SaaS / Full-Stack Next.js Web Application (Codebase + Documentation + Database/Security Contracts).
* **Revenue-Generating vs. Pre-Revenue Reality:**
  * **Historical Revenue / Users / Traffic:** **No data available** (`$0` MRR, `0` live paying tenants, `0` verified pageviews).
  * **Monetization Code Implemented:** Authoritative server-side Stripe checkout (`/api/payments/intent`, `/api/payments/webhook`), promo/voucher pricing engine (`/offers`), multi-branch runtime theming, and optional license verification (`commercial/license-verifier.mjs`).

---

## 3. Best-Fit Marketplace Assessment

| Marketplace | Suitability | Reasoning Anchored to Codebase State |
| :--- | :---: | :--- |
| **Flippa** *(Primary Recommended)* | **Best Fit** | Designed for pre-revenue, newly built full-stack web apps and SaaS starter assets with transparent replacement-cost valuation (`$14,000–$18,500`) and built-in escrow. |
| **Acquire.com** *(Secondary)* | **Conditional Fit** | Optimized for revenue-generating SaaS with verified MRR/ARR (`No data available` here). Viable as a pre-revenue code/asset acquisition listing only when positioned transparently as an engineering asset sale. |
| **Direct Escrow.com** | **Strong Alternative** | Ideal for boutique hotel groups, hospitality software agencies, or strategic buyers originating via `/buy`. |
