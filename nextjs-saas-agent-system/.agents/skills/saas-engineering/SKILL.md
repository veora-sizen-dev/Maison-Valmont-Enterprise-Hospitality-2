---
name: saas-engineering
description: >
  Plan and deliver complete SaaS features end-to-end in a Next.js TypeScript repo.
  Use for product requirements, architecture decisions, vertical slices, feature
  implementation, code review, and definition-of-done work.
---

# SaaS Engineering

Use this skill for end-to-end SaaS product work. Start with `AGENTS.md`, `docs/ARCHITECTURE.md`, and `docs/DECISIONS.md`.

## Procedure

1. Convert the request into a user story and testable acceptance criteria.
2. Identify actor(s), role/permission, tenant boundary, data lifecycle, and edge cases.
3. Draw the smallest vertical path: route/UI → server action or route handler → domain service → DAL → database/provider.
4. Identify side effects, idempotency, retries, notifications, audit events, and rollback requirements.
5. Check security and privacy before implementation.
6. Implement the backend contract and tests before or alongside UI wiring.
7. Implement UI states for loading, empty, success, validation errors, server failure, and access denied.
8. Run the verification matrix and inspect the diff.
9. Update API, data, environment, and operational docs.

## Acceptance-criteria format

Use observable statements, for example:

- Given a signed-in member of workspace A, when they open a record owned by workspace A, then only fields allowed by their permission are returned.
- Given a member of workspace B, when they request the same record ID, then the response reveals no protected record data.
- Given malformed or oversized input, the server rejects it with a stable validation response and performs no write.
- Given the same event is delivered twice, the second delivery does not duplicate the side effect.

## Non-goals

Do not invent billing tiers, retention rules, tenant strategy, compliance certification, or provider commitments. Record unresolved items for owner decision.

## Verification

Run the relevant commands listed in `docs/ENVIRONMENT.md`, complete `checklists/FEATURE_DELIVERY.md`, and report any check not executed.
