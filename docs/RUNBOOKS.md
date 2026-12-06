# Production Operations Runbooks — [PRODUCT_NAME]

## 1. Initial Tenant-Owner Administrative Bootstrap
1. Ensure `ADMIN_BOOTSTRAP_SECRET` is configured on the server environment (`>= 16` chars high-entropy secret).
2. Sign in via `/account` using Email/Password (must complete email verification) or Google OAuth.
3. Open `/admin` -> **First-Run Tenant Owner Setup**, enter the `ADMIN_BOOTSTRAP_SECRET`, and click **Initialize Tenant Owner**.
4. Verify `/api/admin/bootstrap` returns `201` (`initialized: true`) and creates atomic lock documents `/system/bootstrap` and `/admins/{uid}`. Subsequent bootstrap requests will automatically return `409 Conflict`.

## 2. Storefront Catalog Onboarding
1. Sign in as the bootstrapped `tenant_owner`.
2. Navigate to `/admin` -> **Growth, APIs & RBAC**.
3. Click **Initialize Sample Hospitality Catalog** to write initial `settings`, `menu_items`, `dining_tables`, `rooms`, `offers`, `content`, and `media` documents via authenticated Firestore transactions. Replace sample items with the venue's live offerings.

## 3. Stripe Webhook & Payment Verification
1. Register `https://<your-domain>/api/payments/webhook` in Stripe Dashboard for `payment_intent.succeeded`, `payment_intent.payment_failed`, and `charge.refunded`.
2. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in runtime secrets.
3. Confirm `/api/ready` reports `"stripe": "configured"`.

## 4. Firestore Public Catalog Backup & Commercial License Verification
1. Run `npm run db:backup -- --dry-run` to inspect configured target collections (`settings`, `menu_items`, `dining_tables`, `rooms`, `offers`, `content`). Run `npm run db:backup` in an authenticated production environment to snapshot public catalog collections to `.backups/` (gitignored).
2. Check runtime commercial license enforcement via `GET /api/license/verify` or validate signed HMAC license envelopes via `POST /api/license/verify` (`{"licenseKey": "LIC.<payload>.<hmac>"}`).
3. Edge middleware (`middleware.ts`) assigns `x-request-id` correlation headers across requests and enforces `Cache-Control: no-store, no-cache, must-revalidate, private` on `/api/*`, `/admin/*`, and `/account/*`.

## 5. Build Verification & Deployment
Run before deploying:
```bash
npx --yes tsx --test tests/hospitality-platform.test.ts tests/firestore-rules-spec.test.ts tests/security-compliance.test.ts tests/permissible-use.test.ts
npx eslint firestore.rules
npx tsc --noEmit
npm run lint
npm run build
npm run verify:release
```
Deploy updated security rules whenever `firestore.rules` changes (`firebase deploy --only firestore:rules`).
