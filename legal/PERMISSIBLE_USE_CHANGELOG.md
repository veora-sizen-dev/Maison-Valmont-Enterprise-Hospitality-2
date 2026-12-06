> **Status:** Template — requires scholarly and legal review.  
> **Compliance Note:** Template — requires owner completion and legal review.

# Permissible-Use Policy Changelog

**Product:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0` · Production Edition)  
**Machine-Readable Descriptor:** `/legal/permissible-use.json`  
**Owner:** `[OWNER_LEGAL_NAME]`  
**Scholarly Reference:** `[SCHOLARLY_REFERENCE]`

---

## `[1.0.0]` — Initial Permissible-Use (Halal-Only) Protection Release

- **Added `/legal/PERMISSIBLE_USE_POLICY.md`:** Purpose-based restriction framework (neutral to user identity, religion, and nationality) enumerating 8 prohibited categories (`gambling_chance`, `intoxicants_drugs`, `pornographic_obscene`, `riba_speculative`, `fraud_scams`, `hate_violence`, `privacy_rights_violation`, `prohibited_goods_trade`), flow-down obligation, compliance audit evidence on request, immediate revocation without refund + takedown remedies, precedence, severability, and `[JURISDICTION]` governing law.
- **Updated Legal & Manifests:** Embedded permissible-use clauses into `LICENSE`, `legal/EULA.md`, `legal/COMMERCIAL_LICENSE.md`, `legal/TERMS_OF_SALE.md`, `README.md`, and `ABUSE_REPORTING.md`, and referenced `/legal/permissible-use.json` from `package.json`, `metadata.json`, `commercial/product.json`, and `shared/lib/ip-protection.ts`.
- **Added Structural Guards & Tooling:** Created `/shared/lib/permissible-use.ts` (disabled-by-default acceptance gate & UGC filter), `/shared/config/third-party-controls.ts` + `/legal/THIRD_PARTY_CATEGORY_CONTROLS.md`, `/legal/CONTENT_MODERATION_POLICY.md`, and CI scanner `/scripts/scan-permissible-use.mjs` with `/legal/permissible-use-allowlist.json`.
- **Extended Commercial Certificates & Offline Verifier:** Added `permissibleUseScope` and `revocationStatus` to License ID/Certificate templates, `purchase-record.schema.json`, and `/commercial/license-verifier.mjs`.
- **Extended Evidence & SBOM:** Added prohibited-category dependency flagging in `/security/sbom.cdx.json` and `/legal/THIRD_PARTY_NOTICES.md`, plus automated `tests/permissible-use.test.ts` checks.
