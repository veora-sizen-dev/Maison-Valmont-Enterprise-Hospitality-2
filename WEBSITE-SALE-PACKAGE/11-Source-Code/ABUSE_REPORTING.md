# Piracy, Permissible-Use Violation & Abuse Reporting Policy

> **Status:** Template — requires scholarly and legal review. *(Notice: Template — requires owner completion and legal review.)*

**Product:** [PRODUCT_NAME]  
**Rights Holder:** [OWNER_LEGAL_NAME]  
**Abuse, Takedown & Compliance Channel:** **[CONTACT_EMAIL]**

## 1. Reportable Conduct
**[OWNER_LEGAL_NAME]** actively monitors and enforces against unauthorized commercial use, prohibited-purpose deployments, and UGC abuse on **[PRODUCT_NAME]**, including:
- Unauthorized public mirrors or leaked source archives on code-hosting, file-sharing, or torrent platforms;
- Unlicensed resale or template marketplace listings copying **[PRODUCT_NAME]** components, Firestore rules, or visual media;
- Unauthorized multi-tenant commercial operation without an active license key or agreement, or tampering with build fingerprints (`x-build-fingerprint` / `/api/ready`);
- **Permissible-Use Breaches (`/legal/PERMISSIBLE_USE_POLICY.md`):** Operating any deployment for gambling/chance, intoxicants/illicit drugs, pornography/obscenity, interest-based (`riba`) lending or speculative schemes, fraud/scams, hate speech/violence, privacy/rights violations, or prohibited goods/services;
- **UGC & Platform Abuse (`/legal/CONTENT_MODERATION_POLICY.md`):** Fraudulent reviews, harassing concierge/inquiry messages, fraudulent payment testing, credential stuffing, or unauthorized scraping.

## 2. How to Submit an Abuse, Content Takedown, or Infringement Report
Send an encrypted or plain-text report to **[CONTACT_EMAIL]** with subject `[ABUSE]`, `[TAKEDOWN]`, or `[LICENSE VIOLATION]` including:
1. Direct URL(s), domain name, Review/Ticket ID, or platform identifier hosting the unauthorized copy or prohibited activity;
2. Evidence showing the infringement or policy violation (archived screenshots, HTTP header `x-build-fingerprint` capture, or file hashes matching `/ip-evidence/SHA256SUMS.txt`);
3. Your contact details for follow-up.

## 3. Enforcement Escalation & Takedown Procedure
Confirmed violations are escalated via:
1. Immediate UGC hiding/removal and tenant suspension per `/legal/CONTENT_MODERATION_POLICY.md`;
2. Hosting provider / registrar / platform takedown notice (including DMCA per [DMCA_TAKEDOWN_TEMPLATE.md](./DMCA_TAKEDOWN_TEMPLATE.md) and acceptable-use abuse notices);
3. Immediate **revocation without refund** (`revocationStatus = "revoked_breach"`) of any compromised, shared, or violating commercial license certificate / key;
4. Formal legal demand and civil/injunctive remedies under the laws of **[JURISDICTION]**.

