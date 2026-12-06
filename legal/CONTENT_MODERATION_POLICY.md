> **Status:** Template — requires scholarly and legal review.  
> **Compliance Note:** Template — requires owner completion and legal review.

# Content Moderation, Abuse Intake & Takedown Policy (UGC)

**Product:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0`)  
**Owner / Platform Operator:** `[OWNER_LEGAL_NAME]`  
**Abuse & Takedown Contact:** `[CONTACT_EMAIL]`  
**Governing Jurisdiction:** `[JURISDICTION]`  
**Scholarly Reference:** `[SCHOLARLY_REFERENCE]`

---

## 1. User-Generated Content (UGC) Surfaces Covered

This policy applies to every user-supplied text or request flow built into the platform:

1. **Guest Reviews & Testimonials** (`/about` → `features/content/AboutTrustExperience.tsx` → Firestore `reviews` + Admin replies in `features/admin/GrowthAndPlatformPanel.tsx`)
2. **Concierge Desk Requests & Live Chat Threads** (`/services`, `/location` → `/api/inquiries` → `concierge_requests`, `concierge_threads`)
3. **Contact Inquiries, Job Applications & Event RSVPs** (`/api/inquiries` → `contact_inquiries`, `job_applications`, `event_rsvps`)
4. **Gift Voucher Dedication Messages** (`/offers` → `/api/inquiries` → `gift_vouchers`)

---

## 2. Technical Protections Already Active & Optional Guards

- **Verified Identity Enforcement:** Persistent submissions to `/api/inquiries` and Firestore guest-owned collections require verified Firebase Authentication (`emailVerified === true`) with strict `ownerUid` isolation in `firestore.rules`.
- **Input Sanitization & Rate Limiting:** Server handlers sanitize plain text (`sanitizePlainText`) and enforce IP rate limiting (`checkServerRateLimit`).
- **Optional Permissible-Use UGC Filter (`shared/lib/permissible-use.ts`):** When an operator sets `ENABLE_PERMISSIBLE_USE_UGC_MODERATION="true"`, `evaluateContentModeration()` checks submitted text against prohibited categories before storage (disabled by default to preserve baseline behavior).

---

## 3. Prohibited UGC Standards

Users may not submit content promoting or facilitating any category barred by `/legal/PERMISSIBLE_USE_POLICY.md`, including: gambling/wagering links, intoxicants/drugs promotion, sexually explicit/obscene text, interest-bearing (`riba`) loan solicitations or scams, fraud/phishing URLs, hate speech/violence incitement, doxxing/privacy breaches, or illicit goods advertisements.

---

## 4. Abuse-Reporting Channel

Reports of policy-violating reviews, concierge messages, or tenant listings may be sent to **`[CONTACT_EMAIL]`** with subject `[PERMISSIBLE-USE ABUSE]` including:
- Specific route/URL, Review ID, or branch location
- Quote or screenshot of the objectionable content and the violated category from `/legal/PERMISSIBLE_USE_POLICY.md`
- Reporter contact details (kept confidential unless disclosure is legally compelled)

---

## 5. Takedown & Escalation Procedure

| Stage | Action | Target SLA |
| --- | --- | --- |
| **1. Triage** | Log report, confirm receipt, and inspect flagged record in `/admin` or Firestore (`reviews` / `concierge_*`). | `[24 hours]` |
| **2. Immediate Hide / Takedown** | Set violating review status off `published` (e.g., `hidden` / delete via admin RBAC) or purge unlawful/abusive PII immediately. | `[24–48 hours]` (immediate for severe harm/PII leaks) |
| **3. Account / Tenant Action** | Suspend abusive guest UID; issue formal breach warning or **revoke license without refund** if operated by a non-compliant tenant. | Within `[48 hours]` |
| **4. Appeal & Audit Log** | Record moderation action in `audit_logs`; review good-faith appeals submitted to `[CONTACT_EMAIL]` within `[5 business days]`. | `[5 business days]` |

---

*Template — requires scholarly and legal review.*
