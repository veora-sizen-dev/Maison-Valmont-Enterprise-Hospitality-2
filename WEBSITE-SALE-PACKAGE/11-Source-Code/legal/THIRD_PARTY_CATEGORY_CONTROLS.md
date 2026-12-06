> **Status:** Template — requires scholarly and legal review.  
> **Compliance Note:** Template — requires owner completion and legal review.

# Third-Party Services & Ad Network Category Controls

**Product:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0`)  
**Owner:** `[OWNER_LEGAL_NAME]`  
**Machine-Readable Config:** `/shared/config/third-party-controls.ts`

---

## 1. Ad Networks (Current Status: None Integrated)

- **Audit Result:** No ad network SDKs (`AdMob`, `AdSense`, `Google Ad Manager`, `DoubleClick`) are installed in `package.json`, and `next.config.ts` Content-Security-Policy (`script-src`, `frame-src`, `connect-src`) omits all advertising domains.
- **Required Configuration if Ads Are Added Later:** Operators enabling AdMob/AdSense MUST configure Sensitive Category & IAB category blocking in their ad console per `BLOCKED_THIRD_PARTY_CATEGORIES` in `/shared/config/third-party-controls.ts`:
  - Block **Gambling & Betting** (`IAB9-7`, `IAB7-39`)
  - Block **Alcohol & Intoxicants** (`IAB8-5`, `IAB8-18`)
  - Block **Adult / Sexually Suggestive Content** (`IAB25-3`, `IAB26`)
  - Block **Speculative / Get-Rich-Quick / Interest Lending** (`IAB13-4`, `IAB13-7`)
  - Block **Hate, Violence, Malware & Contraband** (`IAB25-*`)

---

## 2. Google Gemini API (`@google/genai`)

- **Metadata Capability:** `metadata.json` declares `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` and `@google/genai` is installed for server-side extensions.
- **Configured Safety Blocking:** `/shared/config/third-party-controls.ts` defines `GEMINI_PERMISSIBLE_SAFETY_SETTINGS` with `HARM_CATEGORY_HATE_SPEECH`, `HARM_CATEGORY_HARASSMENT`, `HARM_CATEGORY_SEXUALLY_EXPLICIT`, and `HARM_CATEGORY_DANGEROUS_CONTENT` all set to `BLOCK_LOW_AND_ABOVE`. Any server-side Gemini route added by the operator must attach these safety settings and reject prompts targeting prohibited categories.

---

## 3. Stripe Payments (`app/api/payments/intent/route.ts`)

- **Authoritative Scope:** Checkout intents strictly validate `domain: z.enum(['dining', 'hotel'])` against Firestore catalog documents and calculate totals server-side (`calculateOrderTotals`).
- **Riba / Interest Avoidance:** Operators MUST disable interest-bearing Buy-Now-Pay-Later / credit-lending payment methods (`affirm`, `klarna`, `afterpay_clearpay` in `STRIPE_PERMISSIBLE_CHECKOUT_CONFIG`) in the Stripe Dashboard and configure only compliant hospitality merchant category codes (`MCC`).

---

## 4. Media, Fonts & Cloud Hosts (`next.config.ts`)

`next.config.ts` locks `Content-Security-Policy` strictly to `'self'`, `fonts.googleapis.com` / `fonts.gstatic.com`, `picsum.photos`, Google/Firebase auth endpoints, and `api.stripe.com` / `js.stripe.com`, preventing arbitrary unvetted third-party embeds or ad trackers.

---

*Template — requires scholarly and legal review.*
