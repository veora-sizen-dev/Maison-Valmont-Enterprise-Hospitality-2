# Deployment Guide

This document describes the release process, not a preselected production host.

## 1. Hosting selection

Choose a host only after checking the installed Next.js version, Node.js support, App Router behavior, streaming, image optimization, caching, background work, database network access, region/data requirements, cost, and rollback.

Candidates for Google-oriented hosting:

- **Firebase App Hosting**: preconfigured Next.js support and GitHub integration. Verify the current active framework and Node.js support matrix; versions outside active support may be preview-only.
- **Google Cloud Run**: official Next.js deployment path using Node.js/server or Docker. Suitable for applications requiring container/runtime control.

See `references/official-sources.md` for the official setup documentation.

## 2. Pre-deployment gates

- Clean working tree and reviewed commit.
- CI passes lint, typecheck, tests, and production build.
- Secret scan and dependency checks pass.
- Environment variables validated; secrets stored in Secret Manager or host secret store.
- Database backup is recent and restore path has been tested.
- Migration is backward-compatible or has a written staged rollout/rollback plan.
- Health check, error reporting, logs, and alerting are configured.
- Domain, TLS, redirects, cookie settings, CORS/CSP, and callback URLs are verified.
- Staging smoke/E2E tests pass.
- Owner explicitly approves production deploy.

## 3. Cloud Run reference commands

From the Next.js project root, Google Cloud's quickstart uses source deployment:

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud run deploy YOUR_SERVICE_NAME --source . --region YOUR_REGION
```

Review the interactive prompts and IAM/public-access choice. Do not default a private SaaS API to public access without intentionally configuring the application authentication and network posture. Billing may apply.

For secrets, create/manage them in Secret Manager and grant the Cloud Run service identity only the required `roles/secretmanager.secretAccessor` permission on the specific secret(s). Example syntax documented by Google:

```bash
gcloud run deploy YOUR_SERVICE \
  --image YOUR_IMAGE_URL \
  --update-secrets=DATABASE_URL=YOUR_SECRET_NAME:YOUR_VERSION
```

This is a pattern, not a command to run with placeholder values. Do not place real secret values in shell history or source code.

## 4. Firebase App Hosting

Use its official framework setup and GitHub connection instructions. Verify active Node.js and Next.js framework support for the exact versions in the repository. Do not assume the latest major version is active merely because a lower version is supported.

## 5. Rollback and recovery

- Application rollback: redeploy previous known-good immutable release.
- Database rollback: prefer forward-fix or restore strategy; do not assume down migrations recover deleted data.
- Secret compromise: revoke/rotate, update runtime reference, redeploy, inspect audit logs, invalidate affected sessions/tokens.
- Provider outage: degrade gracefully, queue retryable tasks, avoid duplicate writes, and communicate incident status.
- After recovery: run data reconciliation and a post-incident review.
