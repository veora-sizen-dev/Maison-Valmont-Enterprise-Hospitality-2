---
name: deployment-operations
description: >
  Prepare or operate CI/CD, Google Cloud Run, Firebase App Hosting, Node.js hosting,
  runtime configuration, observability, release safety, backups, and rollback for a
  Next.js TypeScript SaaS.
---

# Deployment and Operations

Use for CI, hosting, environment configuration, monitoring, release, scaling, incident response, or rollback.

## Before choosing a host

1. Read the official deployment docs for the installed Next.js version.
2. Check the host's active/preview support matrix for the exact Next.js and Node.js versions.
3. Confirm Node runtime support, streaming/server behavior, image optimization, caching, filesystem assumptions, scheduled jobs, websocket needs, database networking, outbound IP restrictions, and build requirements.
4. Compare cost model, region, data residency, IAM, secrets, logs, metrics, and rollback capabilities.
5. Record the hosting decision in `docs/DECISIONS.md`.

## Google options

- **Cloud Run**: supports deployment of a Next.js app as a Node.js service or container; use a Docker/Node deployment appropriate to app requirements.
- **Firebase App Hosting**: has preconfigured Next.js support and GitHub integration; check its active framework and Node.js support matrix before upgrading.
- **AI Studio Build publishing**: its default web-app build workflow is not proof of complete Next.js runtime support. Use only after a verified Next.js build/preview/deployment test.

## Release sequence

1. Build from a clean commit and reproducible lockfile.
2. Run CI gates and security checks.
3. Validate database migration and backup/restore plan.
4. Configure secrets through a secret manager; use least-privilege service identities.
5. Deploy to staging and run smoke/E2E tests.
6. Review health checks, logs, error rate, latency, resource usage, and database connections.
7. Obtain approval before production deployment or traffic migration.
8. Deploy gradually where supported; monitor after release.
9. Keep rollback and forward-fix steps documented.

## Operations baseline

- Structured logs with request/correlation IDs, no secret/PII payloads.
- Error tracking and alerting for elevated 5xx, failed jobs, webhook lag, auth failures, database errors, and resource exhaustion.
- Health/readiness checks that do not leak internals.
- Backups with tested restoration, not merely configured backups.
- Bounded retries, queues, concurrency, request timeouts, and AI usage budgets.
- Runbooks for deploy rollback, migration incidents, credential rotation, account compromise, and provider outage.

## Verification

Test the exact production build and runtime configuration in staging. Record deployment version, migration version, health status, smoke test result, monitoring window, and rollback owner. Never deploy or change production resources without explicit approval.
