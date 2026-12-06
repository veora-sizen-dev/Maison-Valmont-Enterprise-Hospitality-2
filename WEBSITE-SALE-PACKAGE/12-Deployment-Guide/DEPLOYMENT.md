# 12 — Production Deployment Guide

This guide covers deploying `11-Source-Code` cleanly to **Vercel**, **Docker / Google Cloud Run**, or **Netlify**, alongside **Firebase Firestore Rules/Indexes** and **Stripe Webhooks**.

---

## 1. Pre-Flight Requirements

Before deploying:
1. Create a fresh Firebase project (`Authentication` enabled for Email/Password + Google provider, and `Cloud Firestore` created in Native mode).
2. Create or link a **Stripe** account and generate `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, and webhook endpoint signing secret (`STRIPE_WEBHOOK_SECRET`).
3. Generate two strong random 32+ byte secrets (e.g., `openssl rand -hex 32`):
   * `ADMIN_BOOTSTRAP_SECRET` — for one-time first `tenant_owner` claim via `POST /api/admin/bootstrap`.
   * `LICENSE_SIGNING_SECRET` — if enabling signed tenant license enforcement (`REQUIRE_LICENSE_KEY="true"`).
4. Set canonical URLs (`APP_URL` and `NEXT_PUBLIC_APP_URL`, plus `ALLOWED_ORIGIN`) to your live HTTPS domain (e.g., `https://hospitality.yourdomain.com`).

---

## 2. Deploy Firestore Rules & Composite Indexes

Using Firebase CLI against your new project (`firebase.json`, `firestore.rules`, `firestore.indexes.json`):

```bash
firebase login
firebase use <YOUR_NEW_FIREBASE_PROJECT_ID>
firebase deploy --only firestore:rules,firestore:indexes
```

Wait until Firestore reports all composite indexes (`firestore.indexes.json`) as **Enabled** before running heavy queries on orders, bookings, or audit logs.

---

## 3. Target Option A — Vercel (Recommended for Zero-Config Next.js 15)

The repository ships with a preconfigured `vercel.json` (setting `nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy` headers).

1. Push sanitized `11-Source-Code` to a private GitHub repository.
2. Import the repository into Vercel (Framework Preset: **Next.js**).
3. Add every required variable from `.env.example` in **Project Settings → Environment Variables** (Production & Preview).
4. Ensure `NEXT_PUBLIC_DATA_ADAPTER` is set to `"firebase"` (and verify `NEXT_PUBLIC_FIREBASE_*` and `FIREBASE_PROJECT_ID` match your new project).
5. Deploy (`npm run build` automatically builds the standalone output).

---

## 4. Target Option B — Docker & Google Cloud Run

The included `Dockerfile` uses a multi-stage Node 20 Alpine build targeting `next.config.ts` (`output: 'standalone'`) on port `3000`:

```bash
docker build -t maison-valmont:v2.0.0 .
docker run -p 3000:3000 \
  -e APP_URL="https://hospitality.yourdomain.com" \
  -e NEXT_PUBLIC_APP_URL="https://hospitality.yourdomain.com" \
  -e FIREBASE_PROJECT_ID="your-new-firebase-project-id" \
  -e NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-new-firebase-project-id" \
  -e NEXT_PUBLIC_FIREBASE_API_KEY="..." \
  -e NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="..." \
  -e NEXT_PUBLIC_FIREBASE_APP_ID="..." \
  -e ADMIN_BOOTSTRAP_SECRET="..." \
  -e STRIPE_SECRET_KEY="sk_live_..." \
  -e STRIPE_WEBHOOK_SECRET="whsec_..." \
  maison-valmont:v2.0.0
```

For Google Cloud Run:
* Supply `FIREBASE_PROJECT_ID` and ADC service account permissions (`roles/datastore.user` and Firebase Auth token verification) via the Cloud Run service runtime identity.
* Expose port `3000` (`--port 3000`).

---

## 5. Target Option C — Netlify

`netlify.toml` defines `command = "npm run build"`, `publish = ".next"`, and matching security headers. Install the official `@netlify/plugin-nextjs` runtime in Netlify UI or `netlify.toml`, configure all `.env.example` variables in Netlify Site Configuration, and deploy.

---

## 6. Configure Stripe Webhooks & Verify Readiness

1. In Stripe Dashboard → **Developers → Webhooks**, add endpoint:
   * URL: `https://your-domain.com/api/payments/webhook`
   * Events: `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`
2. Copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET` in your hosting environment variables and redeploy.
3. Verify live deployment health:
   * `GET https://your-domain.com/api/health` → expects HTTP `200`
   * `GET https://your-domain.com/api/ready` → expects HTTP `200` (`"status": "ready"`, Firestore reachable, origin/Stripe checks reported)
   * `GET https://your-domain.com/robots.txt` → confirms `/admin` & `/account` disallowed
   * `GET https://your-domain.com/sitemap.xml` → lists only public canonical URLs (no `/admin` or `/account`)
4. Visit `/admin` once signed in with Firebase Auth and run the one-time `POST /api/admin/bootstrap` setup using `ADMIN_BOOTSTRAP_SECRET` to claim `tenant_owner`. Immediately verify subsequent calls return `409 Conflict` (bootstrap locked).
