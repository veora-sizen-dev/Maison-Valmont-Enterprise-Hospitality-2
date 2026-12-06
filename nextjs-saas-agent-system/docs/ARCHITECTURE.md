# Reference SaaS Architecture

**Status:** Proposed baseline. Product-specific decisions must be recorded in `DECISIONS.md` before provider-dependent implementation.

## 1. Architectural goals

- Secure multi-user SaaS with clearly defined data ownership and permissions.
- Fast user-facing routes with minimal client JavaScript.
- Server-side control over data access, business rules, and secrets.
- Modular monolith first; extract services only for independently justified scaling, ownership, or reliability needs.
- Provider-independent domain logic for payments, email, storage, analytics, AI, and jobs.
- Reproducible builds and automated checks in GitHub.

## 2. Logical components

```text
Browser
  │ HTTPS
  ▼
Next.js App Router
  ├── Marketing / public pages
  ├── Authenticated application routes
  ├── Server Components (read-oriented UI)
  ├── Server Actions (validated user mutations)
  └── Route Handlers (public APIs, webhooks, integrations)
          │
          ▼
Application / Domain layer
  ├── Use cases and business rules
  ├── Authorization policies
  ├── Input schemas and DTO mapping
  ├── Idempotency / transaction boundaries
  └── Provider ports / interfaces
          │
          ▼
Server-only Data Access Layer
  ├── Session / membership checks
  ├── Tenant-scoped queries where applicable
  ├── Database repositories / queries
  └── Minimal DTOs
          │
          ├──────── PostgreSQL (recommended candidate)
          ├──────── Auth provider
          ├──────── Payment provider
          ├──────── Email provider
          ├──────── Object storage
          ├──────── Queue / scheduled jobs
          └──────── AI provider
```

## 3. Suggested repository structure

Adapt to the repository's existing structure; do not perform a large reorganization without need.

```text
src/
  app/
    (marketing)/
    (auth)/
    (app)/
    api/
  components/
    ui/
    shared/
  features/
    <domain>/
      components/
      schemas/
      actions.ts              # thin Server Action adapters, if used
      service.ts              # domain use cases
      repository.ts           # data-access interface/implementation
      types.ts
  server/
    auth/
    dal/
    db/
    policies/
    integrations/
      billing/
      email/
      storage/
      ai/
    jobs/
  lib/
    env.ts
    errors.ts
    logger.ts
  config/
  types/

docs/
tests/
  unit/
  integration/
  e2e/
```

Keep any module that accesses secrets, privileged APIs, server session state, or the database behind a server-only boundary. Only put safe UI primitives in `components/ui`.

## 4. Request lifecycle

### Read

1. Request enters App Router.
2. Server-side session and active workspace are resolved.
3. DAL verifies membership and resource permissions.
4. Query is scoped to the user/tenant as applicable.
5. DAL maps the result to a minimal DTO.
6. Server Component renders the DTO; only data required by a Client Component is passed across the boundary.

### Mutation

1. Server Action or Route Handler parses input with a runtime schema.
2. Authenticated actor and tenant are resolved from trusted server context.
3. Authorization is checked for the exact action and resource.
4. Domain service validates business invariants.
5. DAL writes inside a transaction where necessary.
6. Side effects are enqueued or emitted idempotently.
7. Stable success/error result is returned; sensitive details remain server-side.

### External webhook

1. Read raw request body where required by provider.
2. Verify signature and timestamp/freshness using provider instructions.
3. Validate event structure.
4. Insert provider event ID with a uniqueness constraint.
5. Process state transition transactionally.
6. Record processing result and retry safe failures.
7. Reconcile provider state periodically where appropriate.

## 5. Technology profile (decisions required)

| Concern | Reference candidate | Decision rule |
|---|---|---|
| Framework | Next.js App Router | Keep version pinned by lockfile; read bundled docs. |
| Language | TypeScript strict | No broad `any` or unchecked trust-boundary input. |
| Database | PostgreSQL | Select provider based on reliability, region, networking, backups, and cost. |
| ORM/query layer | Drizzle or an approved alternative | Choose one; avoid mixing ORMs. |
| Validation | Zod or equivalent | Runtime validation at every untrusted boundary. |
| Auth | Maintained auth library/managed provider | Compare session, MFA, organizations, callbacks, pricing, data location, and security. |
| Billing | Provider adapter | Confirm business/country eligibility, currencies, taxes, payout, and product fit. |
| UI system | Existing repo choice | Do not add/design-system-migrate without a reason. |
| Tests | Vitest/RTL + Playwright | Verify actual Next.js compatibility; use E2E for critical async flows. |
| Hosting | Firebase App Hosting or Cloud Run candidate | Check active Next.js/Node support, runtime behavior, cost, and rollback. |

## 6. SaaS domain capabilities

Do not implement all of these unless the product needs them. Each capability needs acceptance criteria and an owner decision.

- Identity: users, sessions, verification, recovery, account linking.
- Organizations: workspaces, memberships, invitations, ownership transfer.
- Authorization: roles, permissions, resource-level access, administrative controls.
- Plans: plan catalog, limits, entitlements, trials, subscriptions, billing events.
- Core domain: product-specific entities and workflows.
- Notifications: user preferences, templates, delivery state, unsubscribe/consent rules.
- Files: ownership, metadata, upload policy, scanning, retention, download authorization.
- Operations: audit trail, feature flags, usage metering, support tooling.

## 7. Multi-tenancy decision

The default is **not** to assume every SaaS is multi-tenant. The product owner must select single-user, team/workspace, or another ownership model. If multi-tenant:

- Derive tenant membership server-side.
- Scope all data access and background work to tenant.
- Consider tenant ID in foreign keys, uniqueness, and indexes.
- Test cross-tenant access and export/search/count paths.
- Keep platform-admin access separate from tenant-admin access.

## 8. Background work

Do not execute long-running tasks inside a request when a durable job system is required. Define job payload schemas, retries, deduplication keys, timeouts, dead-letter handling, tenant context, idempotency, and operator visibility. Never use untrusted client tenant IDs as the job's authorization source.

## 9. Caching and consistency

- Cache only data whose access scope and freshness are understood.
- Do not treat cache keys as access control.
- Avoid shared caching for personal/tenant-scoped data unless the key and invalidation model are proven safe.
- Document invalidation after writes, plan changes, membership changes, and permission revocation.
- Read the installed Next.js version's cache docs before using version-specific APIs.

## 10. Architecture change control

Update `DECISIONS.md` for any material change to the framework, database, ORM, auth, tenancy, billing, event processing, hosting, data residency, or compliance posture. Prefer an ADR describing context, options, decision, consequences, owner, and date.
