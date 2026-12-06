> **Status:** Template — requires owner completion and legal review.

# Commercial Support Policy

**Product:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0` · Production Edition)  
**Owner / Support Provider:** `[OWNER_LEGAL_NAME]`  
**Support Contact:** `[CONTACT_EMAIL]`  
**Operating Hours:** `[SUPPORT_HOURS — e.g., Monday–Friday 09:00–18:00 UTC]`  
**Governing Jurisdiction:** `[JURISDICTION]`

---

## 1. Covered Support Scope

During an active support term specified in the Licensee's Order Form or License Certificate, `[OWNER_LEGAL_NAME]` provides support for unmodified builds of the Production Edition (`v2.0.x`), including:

- Installation, environment configuration (`.env.example` variables, Firebase/Firestore rules deployment, Stripe webhook verification)
- Reproducible defects in core UI routes, API endpoints, DAL adapters, or security gates
- Security advisories and dependency patch guidance documented in `/security/`

---

## 2. Support Exclusions

Standard commercial support excludes:

- Defects introduced by Licensee modifications to application source code, Firestore rules, or database schemas
- Third-party SaaS outages or account suspension (Google Cloud/Firebase, Stripe, Gemini API, DNS/CDN hosts)
- Bespoke feature development, custom visual rebranding beyond runtime design tokens, or white-glove cloud migration unless contracted via a separate Statement of Work (SOW)

---

## 3. Target Response Windows (Template — Customize Per Tier)

| Severity | Definition | Target Initial Response |
| --- | --- | --- |
| **P1 — Critical** | Complete production outage or active security vulnerability in unmodified release | `[4 business hours]` |
| **P2 — High** | Core booking, checkout, or admin workflow impaired with no workaround | `[1 business day]` |
| **P3 — Normal** | Non-blocking UI defect, configuration question, or general usage inquiry | `[2 business days]` |

---

*Template — requires owner completion and legal review. Fill in `[SUPPORT_HOURS]`, SLA commitments, and tier terms prior to sale.*
