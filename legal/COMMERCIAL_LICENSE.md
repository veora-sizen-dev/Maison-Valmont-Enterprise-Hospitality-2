> **Status:** Template — requires owner completion and legal review. *(Permissible-use terms: Template — requires scholarly and legal review.)*

# Commercial License Agreement

**Product:** `Maison Valmont — Enterprise Hospitality Platform` (`Version 2.0.0` · `Production Edition`)  
**Stack:** Next.js `15.5.29`, React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS v4, Firebase JS/Admin SDK, Stripe Node SDK, Zod  
**Licensor:** `[OWNER_LEGAL_NAME]`  
**Copyright:** `Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.`  
**Governing Law & Venue:** `[JURISDICTION]`  
**Scholarly Reference:** `[SCHOLARLY_REFERENCE]`  
**Licensing Inquiries:** `[CONTACT_EMAIL]`

---

## 1. Ownership
`[OWNER_LEGAL_NAME]` owns all intellectual property rights in the Software, including source modules, architectural layouts, Firebase security rules (`firestore.rules`), data schemas, TypeScript contracts, tooling scripts, and proprietary media assets. No open-source license is granted over Licensor's code (`"license": "SEE LICENSE IN LICENSE"`). All rights not expressly granted are reserved.

## 2. Permitted Commercial Use (Purpose-Only Scope)
Under a valid, paid Commercial License Certificate (`/commercial`), Licensee may deploy the Software solely for **lawful and ethical commercial purposes consistent with Islamic principles** (`/legal/PERMISSIBLE_USE_POLICY.md`), unrestricted by the identity, religion, or nationality of any person:
- **Production Deployment:** Compile, configure, and run the Software on production cloud infrastructure (such as Vercel, Cloud Run, Netlify, or Cloudflare) for the number of tenants, branches, or environments stated on Licensee's License Certificate.
- **Customization:** Modify branding tokens, hotel/restaurant catalogs (ensuring alignment with `/legal/PERMISSIBLE_USE_POLICY.md`), pricing, locales, and environment integrations (`FIREBASE_*`, `STRIPE_*`, `RESEND_API_KEY`, `GEMINI_API_KEY`) for Licensee's authorized deployment.
- **Internal Development & Backups:** Maintain private, access-controlled source repositories and disaster-recovery backups strictly for Licensee's authorized engineering personnel.

## 3. Prohibited Commercial & Ethical Acts
Licensee is strictly prohibited from:
1. **Resale & Redistribution:** Reselling, transferring, sharing, publishing, leaking, or redistributing the source code, compiled bundles, media assets, or `firestore.rules` to any third party, whether gratis or for a fee.
2. **Sublicensing:** Granting sub-licenses, OEM rights, or multi-customer reseller SaaS templates without a separate signed Enterprise OEM Addendum from `[OWNER_LEGAL_NAME]`.
3. **Reverse Engineering & Security Circumvention:** Probing, stripping, disabling, or tampering with copyright headers, `PROPRIETARY_METADATA`, `SHA256SUMS.txt`, or optional license/policy-verification tooling.
4. **Repackaging:** Rebranding or repackaging the codebase as a software template, theme, UI kit, starter repository, or competing commercial product.
5. **Public Exposure:** Pushing proprietary modules or private license artifacts to public Git repositories, public S3 buckets, or open registries.
6. **Prohibited Purposes (`/legal/PERMISSIBLE_USE_POLICY.md`):** Operating, promoting, or facilitating: **(a)** gambling and games of chance; **(b)** intoxicants and illicit drugs; **(c)** pornographic or obscene content; **(d)** interest-based (`riba`) lending and speculative schemes; **(e)** fraud, deception, and scams; **(f)** incitement to hatred or violence; **(g)** violation of privacy or others' rights; or **(h)** trade in prohibited goods or services.

## 4. Flow-Down Obligation
Licensee must bind every permitted branch, sub-tenant, contractor, customer, and end user to the permissible-use restrictions in Section 3(6) and `/legal/PERMISSIBLE_USE_POLICY.md`, and maintain moderation/takedown controls per `/legal/CONTENT_MODERATION_POLICY.md`.

## 5. Term, Suspension, Revocation Without Refund & Takedown
- This Commercial License remains effective until terminated.
- `[OWNER_LEGAL_NAME]` may immediately suspend support, **revoke this License and any License Certificate without refund**, and demand immediate takedown of deployments if Licensee breaches Section 3(6) (`/legal/PERMISSIBLE_USE_POLICY.md`), engages in unauthorized redistribution, or fails to cure any curable breach within `[CURE_PERIOD_DAYS]` days of written notice (`[CONTACT_EMAIL]`).
- Upon termination or revocation, Licensee must remove all production deployments, purge all copies of the Software across all storage and CI/CD caches, and certify destruction upon request.

## 6. Audit & Compliance Verification
Upon reasonable written request (`[AUDIT_NOTICE_DAYS]` days' notice, or immediately upon reasonable suspicion of a breach of Section 3(6)), Licensee agrees to provide reasonable evidence demonstrating deployment counts and operational use comply with licensed entitlements and `/legal/PERMISSIBLE_USE_POLICY.md`.

## 7. Precedence, Severability & Governing Law
`/legal/PERMISSIBLE_USE_POLICY.md` takes precedence over any conflicting term regarding permitted or prohibited purposes of use. Invalid provisions are severable without affecting remaining terms. This Agreement is governed by the laws of `[JURISDICTION]`, excluding conflict-of-law principles, with exclusive venue in the competent courts of `[JURISDICTION]`.

