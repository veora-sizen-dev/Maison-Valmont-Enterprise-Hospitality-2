---
name: saas-engineering-system
description: >
  End-to-end engineering workflow for a production SaaS built with Next.js App Router
  and TypeScript. Use when planning a SaaS, defining architecture, implementing a
  vertical feature, changing data/auth/billing/integrations, reviewing security,
  testing, deploying, or operating a GitHub repository with Google AI Studio.
---

# SaaS Engineering System

Use this as the entry point for substantial product engineering tasks. `AGENTS.md` is the always-on contract; this skill defines the full delivery workflow.

## Before starting

1. Read `AGENTS.md`, `docs/ARCHITECTURE.md`, and the relevant entry in `docs/DECISIONS.md`.
2. Inspect the repository and lockfile. Do not assume a blank project.
3. Identify which decisions are already approved and which provider choices remain open.
4. Choose only the specialist skills needed for the task.

## SaaS delivery loop

1. **Discover**: identify user, problem, permissions, tenant scope, primary success state, failure states, data sensitivity, and external dependencies.
2. **Specify**: write acceptance criteria and non-functional requirements (security, reliability, accessibility, performance, observability).
3. **Design**: map UI routes, server boundaries, domain services, DAL functions, data changes, external adapters, and events.
4. **Threat-check**: consider auth bypass, cross-tenant access, injection, abuse, webhook forgery/replay, data exposure, and resource exhaustion.
5. **Implement one vertical slice**: wire real persistence and real error paths; avoid disconnected mock UI.
6. **Verify**: unit/integration/E2E tests as appropriate, typecheck, lint, build, migration validation, and manual UI checks.
7. **Review and document**: inspect diff, update architecture/API/env docs, and record material decisions.
8. **Handoff**: report actual results, unresolved choices, migration instructions, environment variables, rollout and rollback notes.

## Definition of done

A SaaS feature is not complete merely because the UI renders. It must have:

- A clear acceptance criterion with observable behavior.
- Server-side validation and authorization at every trusted boundary.
- Correct persistence, tenancy scope, and transaction/idempotency behavior where applicable.
- Loading, empty, success, failure, and unauthorized states.
- Accessible interaction and responsive behavior.
- Tests for success, validation failure, and unauthorized access; integration/E2E coverage for critical flows.
- Logs/metrics that aid diagnosis without exposing secrets or personal data.
- Documentation for new configuration, API contracts, migrations, and operator actions.

## Specialist skills

- Next.js specifics: `.agents/skills/nextjs-app-router/SKILL.md`
- Data and migrations: `.agents/skills/data-access-and-migrations/SKILL.md`
- Authentication: `.agents/skills/auth-and-authorization/SKILL.md`
- Security: `.agents/skills/security-review/SKILL.md`
- Verification: `.agents/skills/testing-and-verification/SKILL.md`
- Billing: `.agents/skills/billing-and-entitlements/SKILL.md`
- AI Studio: `.agents/skills/google-ai-studio/SKILL.md`
- Deployment: `.agents/skills/deployment-operations/SKILL.md`

## Required checklists

Use `checklists/FEATURE_DELIVERY.md` for each feature and `checklists/RELEASE_READINESS.md` before production release.
