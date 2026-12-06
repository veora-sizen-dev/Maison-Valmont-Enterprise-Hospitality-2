# Architecture Decisions

Record product and technical decisions here. `Proposed` is not approval. Never infer a provider from an example in this pack.

## Decision register

| ID | Decision | Status | Owner | Date | Notes |
|---|---|---|---|---|---|
| ADR-001 | Next.js App Router + TypeScript | Proposed baseline | Product owner | TBD | Confirm existing repository framework and version. |
| ADR-002 | Database provider and PostgreSQL version | Open | Product owner | TBD | Consider region, backups, connection pooling, SLA, pricing. |
| ADR-003 | ORM / query layer | Open | Engineering owner | TBD | Select one approach and standardize migrations. |
| ADR-004 | Authentication provider | Open | Product owner | TBD | Confirm MFA, organizations, social login, recovery, region, pricing. |
| ADR-005 | Ownership / tenancy model | Open | Product owner | TBD | Single-user, workspace/team, or other. |
| ADR-006 | Billing processor and commercial model | Open | Product owner | TBD | Confirm merchant eligibility, countries, currencies, payout, tax, fees. |
| ADR-007 | Email delivery provider | Open | Product owner | TBD | Include domain verification, suppression, deliverability, costs. |
| ADR-008 | File/object storage provider | Open | Engineering owner | TBD | Include private access, signed URLs, lifecycle, scanning. |
| ADR-009 | Hosting and deployment | Open | Product owner | TBD | Compare Firebase App Hosting, Cloud Run, and other compatible Node hosts. |
| ADR-010 | Background jobs / scheduler | Open | Engineering owner | TBD | Define durability, retry, dedupe, observability. |
| ADR-011 | Testing and UI toolchain | Proposed baseline | Engineering owner | TBD | Verify Vitest/Playwright compatibility for installed Next.js. |

## Required record template

### ADR-XXX: Title

- **Status:** Proposed / Accepted / Superseded / Rejected
- **Date:** YYYY-MM-DD
- **Owner:**
- **Context:** What problem or constraint requires a decision?
- **Requirements:** Security, geography, scale, cost, compliance, user experience.
- **Options considered:** Include meaningful alternatives.
- **Decision:** Exact selected approach and version/tier where relevant.
- **Consequences:** Benefits, trade-offs, migration/vendor lock-in, operational work.
- **Security/privacy impact:** Data sent to third parties, secrets, permissions, retention.
- **Rollback/exit strategy:** How can the decision be reversed?
- **Evidence:** Official docs, tests, pricing/eligibility checks, owner approval.
