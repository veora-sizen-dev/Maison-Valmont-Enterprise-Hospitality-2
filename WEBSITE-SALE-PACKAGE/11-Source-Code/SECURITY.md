# Security Policy & Responsible Vulnerability Disclosure

**Product:** [PRODUCT_NAME]  
**Maintainer / Rights Holder:** [OWNER_LEGAL_NAME]  
**Security Contact Channel:** **[CONTACT_EMAIL]**

## 1. Supported Versions
Security patches and Firestore security rule updates are provided exclusively for the current production release (`v2.0.x`) operated under an active commercial license from **[OWNER_LEGAL_NAME]**.

## 2. Reporting a Security Vulnerability
If you discover a security vulnerability (including authentication bypass, RBAC privilege escalation, Firestore rule weakness, Stripe webhook tampering, XSS/SSRF, or secret leakage), **do not** disclose it publicly or open public issues.

Email **[CONTACT_EMAIL]** with subject line `[SECURITY] <Component> - <Brief Summary>` containing:
1. Affected route, Firestore rule collection, or API endpoint;
2. Clear reproduction steps or proof-of-concept request payload (against a local/staging instance only);
3. Potential confidentiality, integrity, or financial impact assessment.

## 3. Coordinated Disclosure & Response Commitments
- Initial acknowledgment target: within **48 hours** of receipt at **[CONTACT_EMAIL]**.
- Triage & severity classification (CVSS-aligned): within **5 business days**.
- Remediation patch & advisory coordination prior to any public disclosure.

## 4. Baseline Security Architecture
- Default-deny Cloud Firestore security rules (`firestore.rules`) paired with email-verified Firebase Auth (`email_verified == true`), strict key validation, immutable timestamps (`request.time`), and atomic slot locking.
- Timing-safe server-side administrative bootstrap (`/api/admin/bootstrap`) and zero hardcoded personal identities.
- Timing-safe Stripe webhook signature verification (`stripe.webhooks.constructEvent`) and HMAC-SHA256 commercial license validation (`shared/lib/ip-protection.ts`).
- Production browser source maps disabled (`productionBrowserSourceMaps: false`), non-error console logs stripped in production builds, strict CSP & security headers, and `.gitignore` exclusions preventing private keys or `.env` files from entering source control.
