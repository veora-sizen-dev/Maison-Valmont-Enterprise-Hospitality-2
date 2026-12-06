---
name: billing-and-entitlements
description: >
  Design or implement SaaS pricing plans, trials, subscriptions, checkout, invoices,
  payment webhooks, quotas, feature entitlements, cancellations, and billing state.
---

# Billing and Entitlements

Use this skill for plans, payments, subscriptions, invoices, trials, metering, quotas, or access controlled by a commercial plan.

## Do not assume the provider

Check `docs/DECISIONS.md` for an approved processor. Payment provider availability, merchant eligibility, supported countries, currencies, settlement, fees, tax obligations, and prohibited-business rules vary. Do not select Stripe or any provider silently. Record the provider decision before wiring a production integration.

## Domain model

Keep billing provider state separate from application entitlements. A practical domain may include:

- `Plan` / `Price` definitions owned by the application.
- `CustomerAccount` mapped to a provider customer ID.
- `Subscription` with internal status, current period, cancellation state, and provider references.
- `Invoice` / `PaymentAttempt` as required by the product.
- `Entitlement` / `QuotaUsage` that the application checks server-side.
- `WebhookEvent` with unique provider event ID and processing status.

Adapt names and fields to the chosen provider and product. Do not persist payment card data unless legally and technically justified; prefer hosted/tokenized provider components.

## Implementation sequence

1. Confirm plans, billing interval, trial rules, proration, cancellation, refunds, grace period, taxes, and dunning behavior with the owner.
2. Define an internal provider adapter and normalize provider events into domain events.
3. Create hosted checkout/customer portal flows where supported.
4. Verify webhook signatures using the unmodified raw body as required by the provider.
5. Store event IDs under a uniqueness constraint and process idempotently.
6. Make event handling resilient to retries, duplicate delivery, and out-of-order events.
7. Update internal subscription state transactionally.
8. Compute entitlements on the server from trusted internal records, not browser claims.
9. Add audit and reconciliation paths for provider/internal state drift.

## Security and correctness

- Never trust a success redirect as proof of payment.
- Never grant plan entitlements solely because the client reports successful checkout.
- Never place secret keys in `NEXT_PUBLIC_*` variables.
- Do not log full payment payloads or customer secrets.
- Test forged signatures, duplicate events, late events, canceled subscriptions, payment failure, refunds, and upgrade/downgrade transitions.
- Use idempotency keys for provider API calls where supported.

## Verification

Use provider sandbox/test mode only. Prove a complete lifecycle from checkout through webhook processing and entitlement change. Document reconciliation and manual recovery. Do not create live charges or production subscriptions without explicit approval.
