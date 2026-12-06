# Security Review Checklist

## Entry points

- [ ] Public routes, Server Actions, Route Handlers, webhooks, scheduled jobs, uploads, exports, and admin tools inventoried.
- [ ] Every input has server-side validation and reasonable size/complexity limits.
- [ ] Errors do not expose stack traces, secrets, SQL, tokens, or internal records.

## Identity and permissions

- [ ] Session validation occurs server-side.
- [ ] Every protected read and mutation performs authorization.
- [ ] Workspace/tenant membership is verified from trusted server context.
- [ ] Cross-tenant access tests exist.
- [ ] Role/permission changes take effect as required after revocation.

## Common vulnerabilities

- [ ] SQL/NoSQL injection reviewed.
- [ ] XSS and unsafe HTML/Markdown reviewed.
- [ ] CSRF/origin/cookie protections reviewed for the chosen architecture.
- [ ] SSRF and redirect targets constrained.
- [ ] File upload/download authorization and validation reviewed.
- [ ] Rate limits and quotas cover sensitive/expensive endpoints.
- [ ] Sensitive values never reach client bundles.
- [ ] CORS, CSP, security headers, and cookies reviewed.

## Integrations

- [ ] Webhook signature verification and idempotency.
- [ ] OAuth redirect/callback validation.
- [ ] Outbound request timeouts, allowlists, and bounded retries.
- [ ] AI outputs are schema-validated and cannot bypass policy.
- [ ] Secret manager permissions follow least privilege.

## Operational posture

- [ ] Logs/metrics redact sensitive fields.
- [ ] Dependency/secret scanning enabled.
- [ ] Backup/restore and incident process documented.
- [ ] Findings have severity, evidence, owner, mitigation, and status.
- [ ] No unresolved critical/high finding for release scope.
