---
name: data-access-and-migrations
description: >
  Design SaaS persistence, server-only data access layers, SQL/ORM queries, schemas,
  migrations, transactions, tenant isolation, idempotency, and safe data backfills.
---

# Data Access and Migrations

Use for schema changes, queries, persistence, multi-tenant boundaries, reporting, exports, and data migrations.

## Design

1. Read the approved database/ORM decision in `docs/DECISIONS.md`.
2. Identify the domain aggregate, ownership, tenant scope, lifecycle, uniqueness, deletion, and retention needs.
3. Use a server-only DAL. The DAL is the boundary that combines data retrieval with authorization and returns minimal DTOs.
4. Keep SQL/ORM details out of Client Components and presentation-only components.
5. Use database constraints for invariants that must hold under concurrency.
6. Add indexes from measured query patterns; do not index every field by default.

## Tenant safety

- Resolve tenant membership from the verified session and database membership, not a client-supplied tenant ID alone.
- Include tenant ID in every tenant-owned query condition and mutation predicate.
- Prefer composite uniqueness/foreign-key constraints that prevent cross-tenant references where supported.
- Audit exports, counts, search, analytics, background jobs, and admin tooling for tenant leaks.
- Test both same-tenant allow and cross-tenant deny behavior.

## Transactions and concurrency

- Use transactions for multi-step writes that must succeed or fail together.
- Use unique constraints and idempotency records for retries and duplicate events.
- Consider race conditions for plan changes, inventory/quotas, invites, and one-time tokens.
- Use optimistic locking or row-level locking only when the invariant requires it.

## Migration safety

1. Classify the change: additive, compatible, backfill, destructive, or index-heavy.
2. Prefer expand-and-contract: add nullable/new structures, deploy compatible code, backfill in bounded batches, then remove old structures in a later release.
3. Review lock duration, table size, index build strategy, data volume, and rollback limitations.
4. Never drop/rename columns or rewrite production data without explicit owner approval and a recovery plan.
5. Make seed data safe to repeat and never seed real secrets or real customer data.
6. Test migrations against an isolated database snapshot or representative fixture.

## Verification

- Validate schema and generated types.
- Run migrations up from an empty database and from the prior released schema where feasible.
- Test constraints, transactions, idempotency, and tenant isolation.
- Explain backup/restore and rollback strategy. A down migration is not automatically safe for lossy changes.
