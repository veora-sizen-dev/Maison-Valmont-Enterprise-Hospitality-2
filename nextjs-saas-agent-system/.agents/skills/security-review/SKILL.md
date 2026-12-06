---
name: security-review
description: >
  Threat-model, audit, or harden a Next.js TypeScript SaaS for auth bypass, tenant
  leaks, injection, XSS, SSRF, CSRF, secret exposure, webhook abuse, upload abuse,
  rate-limit gaps, dependency risks, and insecure data handling.
---

# Security Review

Use before implementing sensitive features, before launch, after major auth/data changes, and when asked to audit code.

## Review method

1. Define assets: identities, sessions, customer records, tenant data, billing state, secrets, uploads, admin controls, and availability.
2. Define trust boundaries: browser, Server Components, Server Actions, Route Handlers, database, provider APIs, webhooks, jobs, AI models, and admin tools.
3. Enumerate entry points and data flows.
4. Check the controls below and map findings to file/line and a reproducible test.
5. Rank findings by exploitability, impact, exposure, and fix priority.
6. Propose minimal remediation and tests. Do not silently weaken functionality to hide a finding.

## Mandatory checks

- Authentication and authorization are server-enforced on every protected path.
- Tenant isolation covers reads, writes, filters, aggregate queries, exports, files, and asynchronous jobs.
- All untrusted input is validated server-side; ORM parameterization is used; dynamic SQL identifiers are allowlisted.
- Output encoding and safe rendering prevent XSS; untrusted HTML/Markdown is sanitized with a maintained library and strict allowlist if rendering is required.
- SSRF controls restrict outbound destinations, schemes, redirects, DNS rebinding risk, response size, and timeouts for user-controlled URLs.
- Redirect targets are allowlisted or same-origin.
- Uploads enforce size, type/content checks, storage isolation, malware scanning where risk warrants it, and safe download headers.
- Expensive operations have rate limits, quotas, and bounded concurrency.
- Webhook signatures are verified against raw request bodies according to provider guidance; replay/duplicate delivery is handled idempotently.
- Secrets remain server-side, are stored in a secret manager, and are absent from logs, errors, client bundles, source control, and screenshots.
- CORS, CSP, cookie policy, security headers, and error responses match the threat model.
- Dependencies and CI actions are reviewed and kept updated.
- Sensitive personal data is minimized in collection, logs, analytics, AI prompts, and retention.

## AI-specific controls

- Treat user prompts, uploaded files, retrieved documents, and model output as untrusted data.
- Do not execute model-generated code or SQL without deterministic validation and authorization.
- Do not let prompt instructions bypass tenant boundaries, tools, policy checks, or provider allowlists.
- Use structured outputs and schema validation for model results.
- Add spend, token, request, and concurrency limits to AI features.
- Avoid sending confidential customer data to AI providers unless explicitly approved and covered by contractual/privacy review.

## Findings format

For each finding include: severity, affected component, preconditions, impact, evidence, reproduction, remediation, regression test, and residual risk. Separate confirmed vulnerabilities from hardening recommendations and assumptions.

## Exit criteria

No unresolved critical/high finding for the release scope. Medium/low findings have owners, mitigations, and due dates. Complete `checklists/SECURITY_REVIEW.md`.
