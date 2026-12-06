# 04 — Clean-Environment Installation & Setup Guide

## 1. Prerequisites
* **Node.js:** `v20.x` or newer (matching `Dockerfile` & `.github/workflows/ci.yml`)
* **Package Manager:** `bun` (`>= 1.1` recommended, matching `bun.lock`) or `npm` (`>= 10`)
* **Cloud Accounts (for live production mode):**
  * Firebase Project with **Cloud Firestore** and **Firebase Authentication** enabled
  * Stripe Account (Test or Live Secret Key + Webhook Signing Secret)
  * Resend Account *(optional, for transactional email dispatch)*

---

## 2. Step-by-Step Local Installation

### A. Unpack & Install Dependencies
```bash
# Using Bun (recommended, uses included bun.lock)
bun install --frozen-lockfile

# Or using npm
npm install
```

### B. Configure Environment Variables
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Copy `firebase-applet-config.example.json` to `firebase-applet-config.json` (if missing or resetting from placeholders), OR supply all `NEXT_PUBLIC_FIREBASE_*` keys directly inside `.env.local`.
3. Set a strong server bootstrap secret (`>= 16` characters):
   ```env
   ADMIN_BOOTSTRAP_SECRET="replace-with-32-char-random-secret"
   ```

### C. Option 1 — Quick UI Preview (Zero-Credential Mock Mode)
To evaluate every storefront screen, booking calculation, cart drawer, and demo catalog locally without connecting Firebase or Stripe:
```env
NEXT_PUBLIC_DATA_ADAPTER="mock"
```
Run the development server:
```bash
npm run dev
```
Open `http://localhost:3000`.

### D. Option 2 — Full Live Firebase + Stripe Mode
1. In **Firebase Console → Authentication → Sign-in method**, enable:
   * **Email/Password**
   * **Google**
2. In **Firebase Console → Firestore Database**, note whether your database ID is `(default)` or a named database, and set `FIRESTORE_DATABASE_ID` and `NEXT_PUBLIC_FIRESTORE_DATABASE_ID` accordingly.
3. Deploy Firestore Security Rules & Indexes:
   ```bash
   npx firebase-tools deploy --only firestore:rules,firestore:indexes --project <YOUR_FIREBASE_PROJECT_ID>
   ```
4. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in `.env.local`.
5. Start the app (`npm run dev`), create & verify a user at `/account`, then visit `/admin` to execute the one-time **First-Run Tenant Owner Setup** using your `ADMIN_BOOTSTRAP_SECRET`.
6. Inside `/admin` → **White-Label & Growth** → **DAL & Integrations** (or onboarding action), click **Initialize Sample Hospitality Catalog** to populate initial `menu_items`, `rooms`, `dining_tables`, `offers`, `content`, and `settings` documents.

---

## 3. Verification Commands
```bash
npx tsc --noEmit
npm run lint
npx eslint firestore.rules
node scripts/scan-secrets.mjs
node scripts/scan-permissible-use.mjs
npx tsx --test tests/hospitality-platform.test.ts tests/firestore-rules-spec.test.ts tests/security-compliance.test.ts tests/permissible-use.test.ts
npm run build
```
