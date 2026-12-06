# Project Bootstrap Checklist

## Repository and runtime

- [ ] Confirm this repository is the intended SaaS project.
- [ ] Inspect existing `AGENTS.md`, README, lockfiles, scripts, Next.js version, and git status.
- [ ] Confirm Next.js App Router and TypeScript strict mode.
- [ ] Select one package manager and commit one lockfile.
- [ ] Pin a Node.js LTS version compatible with Next.js and target host.
- [ ] Keep environment-specific and service-account credentials out of Git.

## Decisions

- [ ] Product users, roles, and primary user journeys documented.
- [ ] Ownership/tenancy model selected.
- [ ] Database provider and ORM selected.
- [ ] Authentication provider selected.
- [ ] Billing provider/commercial requirements reviewed, if needed.
- [ ] Email, storage, queue, analytics, and AI integrations selected only when required.
- [ ] Hosting, region, cost, and data residency evaluated.
- [ ] Decisions recorded in `docs/DECISIONS.md`.

## Architecture

- [ ] Route groups and domain modules mapped.
- [ ] Server-only DAL and authorization pattern established.
- [ ] Error model and API contract conventions established.
- [ ] Tenant-scoping rules documented if multi-tenant.
- [ ] Database migration and backup/restore process defined.
- [ ] Logging, error tracking, and operational ownership defined.

## Quality and security

- [ ] Lint and typecheck commands work.
- [ ] Unit/integration test runner configured.
- [ ] Playwright or equivalent E2E runner configured for critical journeys.
- [ ] CI runs lint, typecheck, tests, and production build.
- [ ] Secret scanning/dependency scanning enabled where available.
- [ ] `.env.example` contains placeholders only.
- [ ] `.gitignore` excludes local env/secrets/build output.

## Google AI Studio

- [ ] GitHub repository connected/imported intentionally.
- [ ] Agent has read `AGENTS.md` and relevant skills.
- [ ] Framework and lockfile remain intact.
- [ ] Preview limitations are not “fixed” by converting the app to React/Vite.
- [ ] Local/CI Next.js verification is available.
