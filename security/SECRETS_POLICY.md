> **Status:** Template — requires owner completion and legal review.

# Secrets & Credentials Handling Policy

**Product:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0` · Production Edition)  
**Owner:** `[OWNER_LEGAL_NAME]`  
**Compliance / Security Contact:** `[CONTACT_EMAIL]`  
**Effective Year:** `[YEAR]`

---

## 1. Mandatory Rules

1. **Zero Secrets in Version Control or Distribution Packages:** Private credentials, API keys, OAuth client secrets, webhook signing secrets, database passwords, TLS private keys (`*.pem`, `*.key`, `*.p12`), Firebase service account JSON files (`*service-account*`), and `.env*` runtime files (other than `.env.example`) MUST never be committed or included in release archives.
2. **Server-Side Injection Only:** Secrets must be injected exclusively via runtime secret managers (Google Cloud Secret Manager, Cloud Run environment variables, Vercel/CI encrypted secrets, or gitignored `.env.local`).
3. **Browser Prefix Prohibition:** Secrets must NEVER be assigned to `NEXT_PUBLIC_*` environment variables. Only intentional public identifiers (e.g., `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_DATA_ADAPTER`) are permitted in browser-exposed config.
4. **Private Commercial Records Segregation:** Customer PII records (`commercial/records/*`), issued license certificates (`commercial/certificates/*`), and signing keys must remain strictly outside public repositories, container images, and customer source bundles.

---

## 2. Inventory of Runtime Environment Variables

| Variable | Classification | Scope | Storage Guidance |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Secret | Server-only (`app/api/*`) | Cloud Secret Manager / runtime env |
| `STRIPE_SECRET_KEY` | Secret | Server-only | Cloud Secret Manager / runtime env |
| `STRIPE_WEBHOOK_SECRET` | Secret | Server-only | Cloud Secret Manager / runtime env |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | High-Sensitivity Secret | Server-only (`firebase-admin`) | Cloud Secret Manager / runtime env |
| `LICENSE_SIGNING_SECRET` | Optional Commercial Secret | Offline / Server-only | Offline HSM / CI/CD secret vault (never shipped to clients) |
| `REQUIRE_LICENSE_KEY` | Feature Flag (`false` by default) | Server / CLI verifier | Runtime env (`false` unless enforcement enabled by owner) |
| `NEXT_PUBLIC_FIREBASE_*` / `firebase-applet-config.json` (`apiKey`) | Public Client Config | Browser & Server | Non-secret Firebase Web routing config; enforce security via Firestore Rules & authorized domains |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Public Client Config | Browser | Safe publishable token (`pk_test_...` / `pk_live_...`) |

---

## 3. Automated Enforcement & Incident Rotation

1. **Automated Scanner:** Run `node scripts/scan-secrets.mjs` locally and in CI (`.github/workflows/ci.yml`). Any match exits non-zero and blocks release builds.
2. **Incident Rotation Protocol:** If any secret is accidentally committed or leaked:
   - Immediately revoke and rotate the affected key at the provider (Stripe, Google Cloud/Firebase, Gemini API, GPG/signing vault).
   - Purge the secret from Git history (`git filter-repo`) and audit access logs for unauthorized usage.
   - Notify affected stakeholders and legal counsel per `[JURISDICTION]` breach-notification requirements and `/security/VULNERABILITY_DISCLOSURE.md`.

---

*Template — requires owner completion and legal review. Verify all rotation procedures and storage controls against your production cloud environment.*
