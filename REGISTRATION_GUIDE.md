# Manual IP Registration & Commercial Deployment Checklist — [PRODUCT_NAME]

> **Important Legal Disclaimer:** This guide provides an operational checklist prepared for **[OWNER_LEGAL_NAME]**. It does **not** constitute formal legal advice. Before selling, licensing, or publishing **[PRODUCT_NAME]** commercially in **[JURISDICTION]**, have a qualified intellectual-property and commercial contracts attorney review `LICENSE`, `TERMS_OF_COMMERCIAL_USE.md`, privacy disclosures, and registration filings.

---

## Step 1: Replace All Legal Placeholders Across the Repository
Search and replace every placeholder consistently with your verified corporate/legal details:
- `[OWNER_LEGAL_NAME]` — e.g., registered corporate/LLC/sole proprietor legal name
- `[PRODUCT_NAME]` — official commercial product name
- `[YEAR]` — current year of first publication (e.g., `2026`)
- `[CONTACT_EMAIL]` — monitored legal, security, and abuse email (e.g., `legal@yourdomain.com`)
- `[JURISDICTION]` — governing state/country law (e.g., `State of Delaware, USA` or `England and Wales`)

Files containing placeholders:
`LICENSE`, `TERMS_OF_COMMERCIAL_USE.md`, `COPYRIGHT_NOTICE.md`, `NOTICE`, `TRADEMARK_NOTICE.md`, `SECURITY.md`, `ABUSE_REPORTING.md`, `DMCA_TAKEDOWN_TEMPLATE.md`, `IP_AUDIT_AND_INVENTORY.md`, `README.md`, `shared/lib/ip-protection.ts`, `features/content/AboutTrustExperience.tsx`, `widgets/shell/GlobalShell.tsx`, `scripts/apply-copyright-headers.mjs`, and `scripts/generate-evidence-log.mjs`.

---

## Step 2: Re-Run Copyright Headers & Finalize Cryptographic Authorship Evidence
After finalizing placeholder values and any branding customizations:
1. Run `node scripts/apply-copyright-headers.mjs` to ensure every source file displays your exact legal name and year.
2. Run `node scripts/generate-evidence-log.mjs` to regenerate `EVIDENCE_LOG.md` and `evidence-manifest.json` with fresh UTC timestamps and SHA-256 checksums.
3. Optional cryptographic signing & third-party timestamping:
   - Sign `evidence-manifest.json` with your private GPG/PGP key (`gpg --detach-sign --armor evidence-manifest.json`), storing the signature offline (`evidence/*.sig`, ignored by git).
   - Submit the SHA-256 root hash of `evidence-manifest.json` to an RFC 3161 trusted timestamping authority (TSA) or hardware-backed archive.
   - Store a tagged release tarball + `EVIDENCE_LOG.md` in encrypted cold backup / software escrow.

---

## Step 3: Manual Copyright Registration
1. **United States Copyright Office (eCO Portal — `copyright.gov`):**
   - Category: *Literary Work -> Computer Program*.
   - Prepare the required deposit copy (typically the first 25 and last 25 pages of source code per official Circular 61 rules; redact trade secrets per Circular 61 guidelines if filing under trade-secret deposit relief).
   - List `[OWNER_LEGAL_NAME]` as Claimant/Author (or Employer for Hire if created by employees/contractors under signed IP assignment agreements).
   - Record the resulting official registration certificate number in your private records and `DMCA_TAKEDOWN_TEMPLATE.md` (never invent a number before official issuance).
2. **International / Local Copyright Registry (WIPO / National Office):**
   - If operating in jurisdictions with voluntary national software registries (e.g., EU national offices, UK IPO evidentiary deposit, Copyright Office of your country in `[JURISDICTION]`), submit the dated `evidence-manifest.json` archive alongside ownership assignments.

---

## Step 4: Manual Trademark Registration
1. **Clearance Search First:** Run comprehensive searches in USPTO TESS (`tmsearch.uspto.gov`), EUIPO eSearch, WIPO Global Brand Database, and target domain/app stores for `[PRODUCT_NAME]` and any brand marks under Nice Classes **9** (downloadable software) and **42** (SaaS / hospitality software hosting).
2. **File Trademark Applications:** File word mark and/or logo mark applications (`public/icon.svg`) in `[JURISDICTION]` before launching marketing campaigns.
3. **Update `TRADEMARK_NOTICE.md`:** Replace `TM` / unregistered disclaimers with `®` and verified serial/registration numbers **only after** official registration certificates issue.

---

## Step 5: Private Source Repository, CI & Secret Hygiene
1. **Private Hosting Only:** Host the repository strictly in a **private** organization repository (GitHub Enterprise / GitLab Private) with branch protection and signed commits required (`git config commit.gpgsign true`). Never push `.env*`, service accounts, or `.ip-backup/`.
2. **Delete `.ip-backup/` Before Distribution:** Retain `.ip-backup/2026-12-02/` only in your internal archival repository; exclude/remove `.ip-backup/` when packaging customer builds.
3. **Configure GitHub Actions CI Secrets & Java:** The CI workflow in `.github/workflows/ci.yml` configures Java for `@firebase/rules-unit-testing` (`tests/firestore.rules.test.ts`), ESLint, TypeScript, and unit tests.
4. **Provision Runtime Secrets in Firebase App Hosting / Cloud Run / Vercel:**
   - `ADMIN_BOOTSTRAP_SECRET` — high-entropy secret (`openssl rand -hex 32`) required once on `POST /api/admin/bootstrap` to promote the first verified `tenant_owner`.
   - `STRIPE_SECRET_KEY` & `STRIPE_WEBHOOK_SECRET` — live/test Stripe keys for real payment intents, refunds, and webhook verification.
   - `RESEND_API_KEY` & `RESEND_FROM_EMAIL` — verified transactional email sender.
   - `REQUIRE_LICENSE_KEY="true"`, `LICENSE_SIGNING_SECRET`, and `PRODUCT_LICENSE_KEY` — enforce cryptographic commercial license validation per customer deployment.
   - `BUILD_SALT` — unique per-customer salt embedded into `x-build-fingerprint` for leak tracing.
5. **Firebase Console Auth Setup:**
   - Enable **Email/Password** and **Google** sign-in providers in Firebase Authentication.
   - Add your production domain(s) under **Authentication -> Settings -> Authorized domains**.
   - Configure verified sender templates for Email Verification and Password Reset links.
6. **Stripe Customer License Generation (Example Command):**
   Generate a signed `PRODUCT_LICENSE_KEY` locally using your `LICENSE_SIGNING_SECRET`:
   ```bash
   node -e 'const c=require("crypto");const p=Buffer.from(JSON.stringify({tenant:"client-hotel-group",expiresAt:"2027-12-31T23:59:59Z"})).toString("base64url");const sig=c.createHmac("sha256",process.env.LICENSE_SIGNING_SECRET).update(p).digest("hex");console.log("LIC."+p+"."+sig);'
   ```
