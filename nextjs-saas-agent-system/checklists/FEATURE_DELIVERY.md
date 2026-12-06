# Feature Delivery Checklist

## Understand

- [ ] User story and acceptance criteria are testable.
- [ ] Actors, roles, permissions, and tenant scope identified.
- [ ] Loading, empty, success, invalid, failure, and unauthorized states identified.
- [ ] Data classification, retention, and external provider flows identified.
- [ ] Dependencies and side effects identified.

## Design

- [ ] Route and component boundaries are clear.
- [ ] Server/client boundary is minimal.
- [ ] DAL/service/mutation flow is clear.
- [ ] Runtime input/output schemas are defined.
- [ ] Authorization and tenancy checks are server-side.
- [ ] Database invariant, transaction, idempotency, and migration requirements considered.
- [ ] Logging/metrics avoid secrets and unnecessary personal data.

## Implement

- [ ] Real persistence/provider path is connected where required.
- [ ] No fake controls, dead buttons, placeholder success, or silent error swallowing.
- [ ] Error states are useful without leaking internal details.
- [ ] Keyboard, screen-reader, focus, responsive, and contrast behavior considered.
- [ ] Docs and environment inventory updated.

## Test

- [ ] Success path.
- [ ] Validation failure.
- [ ] Unauthenticated and unauthorized paths.
- [ ] Cross-tenant denial when applicable.
- [ ] Duplicate/retry/concurrency path where applicable.
- [ ] Unit/integration/E2E tests appropriate to the change.
- [ ] Lint, typecheck, tests, and build run successfully.

## Handoff

- [ ] Final diff inspected.
- [ ] Migration and deploy instructions documented.
- [ ] Actual checks and results reported.
- [ ] Unverified items and product decisions clearly called out.
- [ ] No commit/push/deploy/external side effect without approval.
