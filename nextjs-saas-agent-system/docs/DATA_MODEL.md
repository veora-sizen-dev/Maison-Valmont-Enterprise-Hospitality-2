# Data Model Design Guide

No complete product schema can be safely invented without the product domain. Use this as the modeling standard and fill the entity map as requirements are approved.

## Core domain questions

For each entity, document:

- Purpose and business owner.
- Primary identifier and external identifiers.
- User/tenant ownership and access rules.
- Required/optional fields, normalization, uniqueness, and constraints.
- Lifecycle and allowed state transitions.
- Creation/update/deletion rules and retention.
- Audit events and sensitive fields.
- Relationships, cascade behavior, and deletion semantics.
- Indexes justified by expected query patterns.

## Optional SaaS platform entities

Only create entities the product actually needs:

- `users`: application profile linked to external auth identity.
- `workspaces`: organization or team boundary, if product is multi-tenant.
- `workspace_members`: user/workspace membership and status.
- `invitations`: hashed/single-use invitation token metadata and expiry.
- `roles` / `permissions`: explicit authorization model where built-in provider roles are insufficient.
- `plans` / `prices`: application-visible plan catalog.
- `subscriptions`: normalized provider subscription state.
- `webhook_events`: provider event ID, type, received/processed status, safe metadata.
- `usage_records`: metered product usage, idempotency key, measured period.
- `audit_events`: actor, action, resource reference, timestamp, safe context.

These examples are not a migration script or a requirement to use every table.

## State and invariants

- Use explicit enumerated domain states and validated transitions.
- Encode uniqueness and referential invariants in the database when possible.
- Treat provider state as input to a normalized internal state machine.
- Avoid storing derived values if they can be safely and efficiently computed; if snapshots are needed, document consistency rules.
- Keep auth-provider IDs and payment-provider IDs distinct from internal primary keys.
- Avoid soft deletion without clear restoration, privacy, query, and retention semantics.

## Multi-tenant constraints

For tenant-owned data, decide whether tenant ID belongs directly in each row and whether composite foreign keys/unique constraints are required to prevent cross-tenant relationships. Every tenant-owned index/query should be reviewed for tenant scope. Add regression tests for cross-tenant access.

## Schema change template

For each migration record: motivation, affected tables, estimated row count, lock risk, forward compatibility, backfill plan, rollback/restore plan, deploy order, and verification query/test.
