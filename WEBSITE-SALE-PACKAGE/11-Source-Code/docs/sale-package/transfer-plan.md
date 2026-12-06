# Secure Asset Transfer Plan & Escrow Sequence

## 1. Escrow Transaction Flow (6 Stages)

1. **Offer & Diligence Review:** Prospective buyer inspects the credential-free sandbox (`/demo`), architectural overview (`/buy`), and `/WEBSITE-SALE-PACKAGE` documentation, and submits an indicative offer (`$14,000–$18,500`).
2. **Asset Purchase Agreement (APA):** Both parties execute a written IP assignment & commercial software sale agreement defining deliverables (`11-Source-Code`, documentation, transition Q&A window) and pre-revenue disclaimers.
3. **Escrow Funding:** Transaction opens inside **Escrow.com** (or Flippa/Acquire.com integrated escrow) with a **5–7 business day inspection period**. Buyer deposits cleared funds before any private transfer occurs.
4. **Sanitized Asset Transfer:** Seller delivers the verified codebase archive (`WEBSITE-SALE-PACKAGE/11-Source-Code`), `SHA256SUMS.txt`, and root `release-manifest.json` (plus private repository transfer or domain EPP auth code if included).
5. **Buyer Clean-Environment Verification:** During the escrow inspection period, the buyer verifies file checksums, runs `npm install`, `npm run lint`, `npx tsc --noEmit`, `npx tsx --test tests/*.test.ts`, `node scripts/scan-secrets.mjs`, and `npm run build`, and tests deployment against their own fresh Firebase & Stripe test accounts.
6. **Escrow Fund Release & Handover Support:** Upon buyer approval, Escrow releases payment to the seller; seller provides 14 days of async technical Q&A and removes any temporary buyer staging references cleanly.

---

## 2. Credentials NEVER Shared Pre-Sale (Strict Security Boundary)

Do **not** share or commit any of the following prior to cleared Escrow funding (or ever inside source archives):
* Local `.env`, `.env.local`, or `.env.production` files.
* Seller personal Google/Firebase console accounts, GCP project credentials, or `firebase-applet-config.json` containing live project identifiers/API keys (provide only `firebase-applet-config.example.json`).
* Service account private keys (`*service-account*.json`, `*.pem`, `*.key`, `*.p12`).
* Any live `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `GEMINI_API_KEY`, `ADMIN_BOOTSTRAP_SECRET`, or `LICENSE_SIGNING_SECRET`.
* Any non-empty records under `commercial/records/` or `commercial/certificates/`.

---

## 3. Post-Sale Execution Sequence

| Step | System | Buyer / Seller Action |
| :---: | :--- | :--- |
| **1** | **Domain (If Applicable)** | Unlock registrar transfer, issue EPP authorization code via Escrow domain holding, verify WHOIS/DNS `A`/`CNAME` propagation to Buyer hosting. |
| **2** | **Source Repository** | Push clean `11-Source-Code` baseline to Buyer's private GitHub organization (verified against `release-manifest.json`) and transfer/remove Seller access. |
| **3** | **Cloud & Hosting** | Create Buyer's Vercel, Google Cloud Run (`Dockerfile`), or Netlify project and connect private repository. |
| **4** | **Database & Auth** | Buyer creates brand-new Firebase project (`Authentication` Email/Password + Google OAuth enabled; `Cloud Firestore` provisioned) and runs `firebase deploy --only firestore:rules,firestore:indexes`. |
| **5** | **Integrations** | Buyer configures own `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` pointing to `https://<buyer-domain>/api/payments/webhook`, plus optional `RESEND_API_KEY` and `GEMINI_API_KEY`. |
| **6** | **Credential Rotation** | Buyer generates completely new high-entropy random values for `ADMIN_BOOTSTRAP_SECRET`, `LICENSE_SIGNING_SECRET`, and `BUILD_SALT` and updates hosting environment variables. |
| **7** | **Legal & Media Swap** | Buyer replaces `UNVERIFIED` sample images in `public/images/` with licensed brand assets and sets legal owner details (`NEXT_PUBLIC_OWNER_LEGAL_NAME`, `NEXT_PUBLIC_LEGAL_CONTACT_EMAIL`) + `/LICENSE` templates. |
| **8** | **Final Verification** | Run `GET /api/ready` (expects `200 ready`), sign in via `/account`, claim initial `tenant_owner` via `POST /api/admin/bootstrap`, confirm subsequent bootstrap calls return `409 Conflict`, and verify `/robots.txt` + `/sitemap.xml`. |
