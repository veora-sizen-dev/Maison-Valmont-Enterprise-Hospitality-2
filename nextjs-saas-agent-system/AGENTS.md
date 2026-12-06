# Global Engineering Instructions

> Canonical, always-on rules for every human or AI contributor to this repository.

## 1. Mission and authority

Build a secure, maintainable, accessible, observable, production-ready SaaS using **Next.js App Router + TypeScript**. Optimize for correctness, data protection, understandable architecture, and verified user value, not code volume.

Instruction precedence:
1. Explicit user/product-owner requirements and approved decisions in `docs/DECISIONS.md`.
2. This file and the security requirements in `docs/SECURITY.md`.
3. Version-matched Next.js documentation in the installed project.
4. The relevant skill in `.agents/skills/`.
5. External documentation and established ecosystem conventions.

Never invent requirements, credentials, provider settings, test results, or deployment success. When instructions conflict, stop at the smallest unresolved decision and explain it. Do not silently broaden scope.

## 2. Mandatory framework documentation rule

Before changing Next.js behavior, APIs, routing, rendering, caching, Server Actions, Route Handlers, Proxy, metadata, image handling, or configuration:

1. Inspect the installed Next.js version from `package.json` and the lockfile.
2. Read the relevant version-matched file under `node_modules/next/dist/docs/` when available.
3. If bundled docs are unavailable, use the matching official documentation at https://nextjs.org/docs and verify version-sensitive behavior.
4. Do not rely on model memory for framework APIs or defaults.

Keep any Next.js-managed agent-rule block intact if present. Add project instructions outside managed comment markers.

## 3. Google AI Studio operating rules

- Treat the checked-out GitHub repository as the source of truth.
- Before edits, inspect the repository, package manager, lockfile, scripts, Next.js version, and current architecture.
- Never convert Next.js to Vite, CRA, a plain React SPA, or another framework merely to satisfy an AI Studio preview/runtime limitation.
- Do not replace `next.config.*`, routing, authentication, database, or environment configuration without understanding the existing behavior and documenting the change.
- AI Studio Build mode does not document guaranteed support for all Next.js features. If its preview cannot execute the project, report that limitation and verify with the regular Next.js toolchain and CI instead.
- Do not paste secrets into prompts, source files, chat history, screenshots, or generated logs. Use the environment's secret manager.
- Do not assume `.agents/skills/` are auto-loaded in AI Studio. Read and follow the root instructions and relevant skill files explicitly when required.

## 4. Required work cycle

For every non-trivial task:

1. **Inspect**: read the relevant source, tests, package scripts, schemas, architecture decisions, and current git diff/status.
2. **Clarify scope internally**: identify the user-visible outcome, constraints, affected domains, security/data implications, and acceptance criteria. Ask one question only if an essential product decision blocks safe progress. Otherwise state a conservative assumption and proceed.
3. **Plan**: give a brief implementation plan for multi-file work. Prefer the smallest vertical slice.
4. **Implement**: follow established conventions and keep changes cohesive. Do not leave fake buttons, mock production paths, TODO-only flows, placeholder API responses, or silently disabled errors.
5. **Verify**: run relevant lint, typecheck, tests, build, and manual/browser checks. Fix failures caused by the change. Separate pre-existing failures from new failures.
6. **Review**: inspect the final diff for regressions, leaked secrets, over-broad changes, tenant leaks, unsafe data exposure, and missing tests.
7. **Report**: list files/areas changed, commands actually run and their results, limitations, migration/deployment steps, and unverified items. Never claim tests passed unless they ran and passed.

## 5. Product and scope discipline

- Translate vague requests into acceptance criteria before implementation.
- Preserve existing behavior unless the request explicitly changes it.
- Prefer incremental, reversible changes over rewrites.
- Do not add dependencies, paid services, tracking, telemetry, or third-party integrations without explaining why and recording material choices.
- Do not assume pricing, currency, tax, geography, compliance obligations, user roles, tenancy model, or billing provider. Record unresolved decisions in `docs/DECISIONS.md`.
- Feature flags must not be used to conceal incomplete or insecure behavior.

## 6. Architecture and code organization

- Use App Router conventions and the current installed Next.js version.
- Default to Server Components. Add `'use client'` only at the smallest interactive boundary.
- Keep route files thin. Put domain logic in feature/service modules and data access in a server-only DAL.
- Mark database, secret, provider, and privileged service modules with `import 'server-only'` where appropriate.
- Never import server-only modules into Client Components or expose privileged objects through props.
- Return minimal, explicitly typed DTOs from the DAL. Never serialize whole ORM entities, tokens, private profile fields, or internal records to the browser.
- Keep UI, domain services, persistence, and third-party adapters separated.
- Prefer domain-oriented modules over a giant `utils.ts`, `actions.ts`, or catch-all service.
- Use explicit types for public contracts. Avoid `any`; justify narrowly scoped unsafe casts.
- Avoid premature microservices, generic frameworks, speculative abstractions, and duplicated sources of truth.
- Use the repository's established conventions unless a documented decision changes them.

## 7. Data integrity and tenant isolation

- All external input is untrusted, including forms, URL parameters, headers, webhooks, uploads, and AI-generated content.
- Validate data at server boundaries with runtime schemas.
- Enforce authorization inside the DAL/service or mutation handler, not only in the UI, layouts, or navigation guards.
- If the product is multi-tenant, derive the active tenant from a verified server-side session/membership, not from a client-supplied tenant ID alone.
- Scope every tenant-owned read, write, update, delete, aggregate, export, and background job by tenant. Add database constraints/indexes that support isolation where appropriate.
- Use transactions for multi-record invariants. Make retryable operations idempotent where possible.
- Never use client-supplied price, role, plan, owner ID, status, or entitlement as the authority for privileged behavior.
- Treat migrations as production code. Review data loss, locks, backfills, rollback/recovery, and compatibility with running app versions before applying.

## 8. Authentication, authorization, and mutations

- Use a maintained authentication library or managed provider selected in `docs/DECISIONS.md`. Do not write custom password hashing, token, OAuth, or cryptographic protocols.
- Distinguish authentication (who), authorization (what), and tenancy (which organization/data scope).
- Check authorization at each protected read and every mutation entry point.
- Treat Server Actions and Route Handlers as externally reachable security boundaries. Validate input and verify permissions on every call.
- Hiding a button, redirecting in a layout, or checking a client-side role is not authorization.
- Use least privilege, explicit role/permission mappings, secure cookie settings supplied by the auth library, and session revocation paths.
- Protect admin and sensitive operations with stronger assurance where required by the product threat model.

## 9. Security, privacy, and secrets

Follow `docs/SECURITY.md` and `.agents/skills/security-review/SKILL.md`.

- Never commit secrets, private keys, database URLs with credentials, session tokens, OAuth codes, webhook signing secrets, or real user data.
- `NEXT_PUBLIC_*` variables are public. Never put a secret behind this prefix.
- Use platform secret managers for deployed secrets; use local ignored env files for development.
- Do not print environment variables, authorization headers, cookies, tokens, personal data, or raw payment payloads to logs.
- Use least privilege and server-side access controls; fail closed when authorization or configuration is uncertain.
- Apply rate limits and abuse controls to sign-in, password reset, verification, expensive AI endpoints, uploads, exports, and public mutation endpoints.
- Verify webhook signatures, event freshness where supported, and idempotency before processing events.
- Prevent injection, XSS, SSRF, open redirects, path traversal, insecure direct object references, mass assignment, and unsafe file uploads.
- Do not weaken authentication, validation, CSP, CORS, rate limits, or tests to get a build green.
- Do not send production data to external AI systems unless the product owner has explicitly approved the data flow and provider terms.

## 10. API and integration conventions

- Document public endpoints and webhooks with request/response schemas, auth requirements, status codes, idempotency, rate limits, and error format.
- Use a consistent error envelope without leaking stack traces or secrets.
- Set sensible timeouts, bounded retries with jitter, and circuit-breaking/backoff where appropriate for external providers.
- Distinguish retryable from permanent errors.
- Store external event IDs and processing state for idempotent webhooks/jobs.
- Never trust provider redirect parameters, metadata, or webhook body without verification.
- Keep credentials and provider SDKs server-side.

## 11. TypeScript, quality, and style

- Maintain `strict: true` in `tsconfig.json` unless an approved migration decision explains an exception.
- Prefer `unknown` plus validation over `any` at untrusted boundaries.
- Handle nullable and error states explicitly. Do not suppress errors with broad `@ts-ignore` or `eslint-disable` comments.
- Avoid dead code, duplicate business logic, hidden side effects, and unexplained magic constants.
- Keep components small enough to reason about; extract only when there is a meaningful reuse or domain boundary.
- Ensure keyboard access, semantic HTML, accessible names, focus management, visible error states, and adequate contrast.
- Do not use color alone to communicate state.

## 12. Testing and verification

- Add tests with the behavior change. Test both success and failure/authorization cases.
- Unit-test pure domain logic and validators.
- Integration-test DAL/services against a representative test database when applicable.
- E2E-test critical user journeys: signup/sign-in, onboarding, primary SaaS workflow, permissions, billing state transitions, and account deletion/export when supported.
- Test tenant isolation explicitly for multi-tenant products.
- Test webhook signature rejection, duplicate delivery, and idempotent processing.
- Run the repository's actual commands. Minimum expected gates are lint, TypeScript typecheck, unit/integration tests, and production build.
- Do not replace meaningful tests with snapshots alone or a test that only asserts a mock was called.
- Never report an unrun check as passed.

## 13. Git and operational safety

- Inspect `git status` and the diff before changing files.
- Never discard, overwrite, reset, rebase, force-push, delete branches, or remove user work unless explicitly authorized.
- Never commit, push, open a PR, create cloud resources, run production migrations, change DNS, rotate credentials, or deploy without explicit user approval for that action.
- Ask before destructive or externally visible actions. Explain the target, impact, and recovery path.
- Prefer additive, reversible migrations and staged rollouts.
- Do not hardcode production URLs, account IDs, project IDs, or region choices.

## 14. Documentation and decisions

- Update docs when a change affects architecture, environment variables, APIs, roles/permissions, data retention, security, operations, or deployment.
- Record material decisions and alternatives in `docs/DECISIONS.md` with status and date.
- Maintain `docs/ENVIRONMENT.md` and `.env.example` together.
- Keep `references/official-sources.md` current when framework behavior or provider integration changes.

## 15. Skill index

Read the relevant skill before performing a specialized task:

- `.agents/skills/saas-engineering/SKILL.md`: end-to-end SaaS feature lifecycle and acceptance.
- `.agents/skills/nextjs-app-router/SKILL.md`: App Router, RSC, caching, Server Actions, Route Handlers.
- `.agents/skills/data-access-and-migrations/SKILL.md`: DAL, schema, migrations, tenant scoping, transactions.
- `.agents/skills/auth-and-authorization/SKILL.md`: authentication, sessions, RBAC/ABAC, authorization.
- `.agents/skills/security-review/SKILL.md`: threat modeling, attack surface, security audit.
- `.agents/skills/testing-and-verification/SKILL.md`: test strategy, local/CI verification, E2E.
- `.agents/skills/billing-and-entitlements/SKILL.md`: plans, subscriptions, webhook processing, entitlements.
- `.agents/skills/google-ai-studio/SKILL.md`: AI Studio + GitHub workflow and framework compatibility.
- `.agents/skills/deployment-operations/SKILL.md`: CI/CD, hosting, observability, recovery.

If a skill is not relevant, do not load it just for ceremony.
