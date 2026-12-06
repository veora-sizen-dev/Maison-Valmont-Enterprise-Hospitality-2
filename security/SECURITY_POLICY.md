> **Status:** Template — requires owner completion and legal review.

# Security Policy

**Product:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0` · Production Edition)  
**Owner / Maintainer:** `[OWNER_LEGAL_NAME]`  
**Security Contact:** `[CONTACT_EMAIL]`  
**Governing Jurisdiction:** `[JURISDICTION]`  
**Effective Year:** `[YEAR]`

---

## 1. Security Architecture Summary

Maison Valmont — Enterprise Hospitality Platform enforces defense-in-depth across its Next.js App Router web tier, server-side API handlers, and Firebase/Firestore persistence layer:

1. **Server-Side Secret Isolation:** API credentials (`GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FIREBASE_SERVICE_ACCOUNT_KEY`) are accessed strictly in server-side runtime contexts (`app/api/*`, `shared/server/*`) and are never exposed via `NEXT_PUBLIC_` browser variables.
2. **Authentication & RBAC:** Privileged operations require verified Firebase ID tokens (`Authorization: Bearer <token>` or signed session cookie) validated server-side with custom-claim / role-allowlist enforcement (`guest`, `staff`, `manager`, `tenant_owner`).
3. **Database Access Rules:** `firestore.rules` enforces tenant isolation, owner-only PII protection, server-only writes for billing/audit records, and explicit role checks validated against unit & emulator specs.
4. **Transport & Browser Hardening:** Production responses include strict Content-Security-Policy (without `unsafe-eval` in production), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy` configured in `next.config.ts`.
5. **Input Validation & Payment Integrity:** API routes validate payloads with Zod schemas, verify Stripe webhook signatures (`stripe.webhooks.constructEvent`), and validate server-authoritative pricing.

---

## 2. Supported Versions

| Version | Edition | Security Maintenance Status |
| --- | --- | --- |
| `2.0.x` | Production Edition | `[OWNER_POLICY: Active security patches until YYYY-MM-DD]` |
| `< 2.0.0` | Pre-Production / Legacy | Unsupported — upgrade to `2.0.x` |

---

## 3. Release Security Gates

Before packaging or deploying a commercial release:

1. Execute `node scripts/scan-secrets.mjs` and confirm **0** secret or PII findings.
2. Execute `node scripts/generate-security-pack.mjs` and confirm **0 critical** advisories in `/security/dependency-audit.json`.
3. Execute automated security, Firestore rules, TypeScript, and ESLint checks (`npx eslint firestore.rules && npx tsc --noEmit && npx tsx --test tests/*.test.ts`).
4. Verify `/ip-evidence/SHA256SUMS.txt` and detach-sign `/ip-evidence/release-manifest.json` using owner GPG or Cosign keys prior to customer delivery.

---

## 4. Reporting Security Issues

Do not disclose suspected vulnerabilities in public issue trackers or forums. Follow `/security/VULNERABILITY_DISCLOSURE.md` and contact `[CONTACT_EMAIL]`.

---

*Template — requires owner completion and legal review. Replace all bracketed placeholders (`[OWNER_LEGAL_NAME]`, `[CONTACT_EMAIL]`, `[JURISDICTION]`, `[YEAR]`) prior to commercial publication.*
