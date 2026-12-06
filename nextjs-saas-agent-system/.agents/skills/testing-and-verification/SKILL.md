---
name: testing-and-verification
description: >
  Create or execute unit, integration, component, browser E2E, regression, migration,
  security, and release checks for a Next.js TypeScript SaaS application.
---

# Testing and Verification

Use when implementing behavior, fixing bugs, setting up CI, validating a release, or reporting confidence.

## Choose the test level

- Unit: deterministic domain logic, parsers, validators, permission functions, pricing/entitlement calculations.
- Integration: DAL + database, transaction boundaries, provider adapters, webhook event processing.
- Component: interactive UI behavior, forms, accessibility states, error rendering.
- E2E: high-value end-user journeys in a browser, including authentication and authorization.
- Security regression: direct calls that bypass the UI, cross-tenant IDs, replayed webhooks, malformed inputs, and abuse boundaries.

Follow the current Next.js testing guide. Async Server Components may need browser-level testing where the chosen unit-test runner does not support them adequately.

## Test design

- Assert observable behavior, not implementation details.
- Include success, validation failure, missing session, insufficient permission, not-found, provider timeout, and retry paths where relevant.
- Use isolated test data and deterministic fixtures. Do not use production credentials or customer data.
- Clean up test-created resources. Ensure parallel tests do not share mutable records.
- Mock provider network calls at an adapter boundary, but retain integration tests for critical provider contracts.
- For multi-tenant systems, explicitly attempt cross-tenant access.
- For webhooks, test invalid signature, duplicate delivery, out-of-order events, and transient failure/retry.

## Verification sequence

1. Format/lint.
2. Typecheck.
3. Focused unit/component tests.
4. Integration tests and migration validation.
5. E2E tests for changed/critical journeys.
6. Production build.
7. Manual UI/accessibility smoke test where applicable.
8. Inspect final diff and CI result.

## Reporting

List each exact command with `PASS`, `FAIL`, `BLOCKED`, or `NOT RUN`. Include relevant output/errors and distinguish failures introduced by the change from pre-existing issues. Never fabricate green checks.
