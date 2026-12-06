# Security and Privacy Baseline

This is an engineering baseline, not a legal compliance certification. Product-specific legal, privacy, tax, and sector obligations must be determined by the owner and qualified advisers.

## 1. Assets and boundaries

Protect user identities, sessions, tenant/customer records, billing state, API keys, webhook secrets, file objects, AI prompts/outputs, audit records, and service availability. Treat browser input, external APIs, webhooks, uploaded files, retrieved documents, and model output as untrusted.

## 2. Identity and authorization

- Use a maintained provider/library. Never implement bespoke password hashing, token signing, OAuth, or recovery cryptography.
- Enforce authorization in server-side DAL/services and every mutation endpoint.
- Re-check sensitive permissions on every request; membership can be revoked after a session is issued.
- Apply least privilege for users, administrators, service accounts, CI, and cloud identities.
- Use secure cookie defaults from the auth provider and explicit session revocation.

## 3. Input and output

- Validate and normalize inputs on the server using schemas.
- Enforce limits on request size, text length, pagination, filters, file size, and batch size.
- Parameterize database operations. Allowlist dynamic SQL identifiers and outbound destinations.
- Escape output by default. Sanitize untrusted rich text/HTML with a narrow allowlist where rendering is required.
- Avoid mass assignment. Map allowed fields explicitly.
- Prevent open redirects, path traversal, SSRF, and unsafe URL fetches.

## 4. Tenant and resource isolation

- Determine tenant membership from a trusted session plus database check.
- Scope every query and mutation by tenant/resource permission.
- Do not trust browser-provided owner IDs or workspace IDs as authorization.
- Use opaque IDs only as defense-in-depth, never as a substitute for access checks.
- Test cross-tenant reads, writes, exports, search, counts, signed file URLs, jobs, and admin features.

## 5. Secrets and configuration

- Use `.env.local` only for local development and ensure it is ignored by Git.
- Commit `.env.example` with fake placeholders only.
- Treat every `NEXT_PUBLIC_*` variable as browser-visible.
- Store deployed credentials in an appropriate secret manager and grant access to the runtime identity only.
- Rotate compromised keys and document a revocation procedure.
- Redact cookies, bearer tokens, API keys, database connection strings, personal data, and payment payloads from logs.

## 6. Abuse and availability

Apply rate limits and quotas according to risk for authentication, password reset, invitations, search, exports, uploads, AI/model calls, public APIs, and expensive mutations. Add request/time/body limits, bounded concurrency, provider timeouts, bounded retries with jitter, and backpressure. Avoid unbounded in-memory work queues.

## 7. Files and media

Store private uploads outside the application web root or in private object storage. Validate declared type and actual content where possible. Generate server-controlled object keys. Apply size quotas, access control, safe response headers, lifecycle/retention, and malware scanning where the threat model warrants it. Do not trust file names or MIME headers alone.

## 8. Webhooks and external services

- Verify signatures using the provider's documented procedure and raw request body where required.
- Record event IDs uniquely and process events idempotently.
- Handle retries, duplicates, reordering, and temporary provider failures.
- Validate outbound destinations and bound response size/time.
- Avoid logging raw secrets or full personal/payment payloads.
- Define provider outage and reconciliation procedures.

## 9. AI features

- Treat prompts, uploaded content, retrieval results, tool output, and model output as untrusted.
- Keep model credentials server-side.
- Use schema-validated structured output for consequential operations.
- Require normal application authorization before tools mutate data or trigger external effects.
- Set per-user/tenant request, token, time, and spend budgets.
- Minimize sensitive data sent to external models and record explicit approval for such data flows.
- Never execute generated shell commands, SQL, or code without sandboxing, deterministic validation, and permission checks.

## 10. Logging, privacy, and retention

Log event names, outcome, request ID, duration, and safe identifiers where appropriate. Avoid logging content by default. Set retention limits and access controls. Support required account data export/deletion workflows only after defining legal retention exceptions and operational dependencies.

## 11. Release security gate

Complete `checklists/SECURITY_REVIEW.md`. Do not release with unresolved critical/high findings in scope. Track medium/low risks with owner, mitigation, and due date. Run dependency and secret scanning in CI or GitHub settings.
