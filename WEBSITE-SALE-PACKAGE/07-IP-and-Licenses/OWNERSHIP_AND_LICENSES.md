# 07 — Ownership, Intellectual Property & Third-Party Licenses (Phase 4)

## 1. Product Ownership & License Declaration

* **Asset Name:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0`, `Production Edition`)
* **Declared License (`package.json` & `LICENSE`):** Proprietary Commercial License (`SEE LICENSE IN LICENSE`)
* **Permissible-Use Layer:** `legal/permissible-use.json` & `legal/PERMISSIBLE_USE_POLICY.md`
* **Status of Legal Templates:** Template documents in `/LICENSE`, `/TERMS_OF_COMMERCIAL_USE.md`, `/COPYRIGHT_NOTICE.md`, `/TRADEMARK_NOTICE.md`, and `/legal/*` intentionally contain owner placeholders (`[OWNER_LEGAL_NAME]`, `[CONTACT_EMAIL]`, `[JURISDICTION]`, `[YEAR]`) and carry the label *"Template — requires owner completion and legal review."*

---

## 2. Third-Party Dependencies & License Distribution

Audited from `legal/THIRD_PARTY_NOTICES.md` (`992` total installed `node_modules` packages scanned):

### 2.1 Direct Runtime & Development Dependencies

| Package | Type | Declared Range | Installed | License |
| --- | --- | --- | --- | --- |
| `next` | Runtime | `^15.4.9` | `15.5.29` | `MIT` |
| `react` | Runtime | `^19.2.1` | `19.3.1` | `MIT` |
| `react-dom` | Runtime | `^19.2.1` | `19.3.1` | `MIT` |
| `firebase` | Runtime | `^13.4.0` | `13.4.0` | `Apache-2.0` |
| `firebase-admin` | Runtime | `^14.5.1` | `14.5.1` | `Apache-2.0` |
| `stripe` | Runtime | `^23.2.0` | `23.2.0` | `MIT` |
| `@google/genai` | Runtime | `^2.4.0` | `2.32.0` | `Apache-2.0` |
| `zod` | Runtime | `^4.6.7` | `4.6.7` | `MIT` |
| `motion` | Runtime | `^12.23.24` | `12.43.0` | `MIT` |
| `lucide-react` | Runtime | `^0.553.0` | `0.553.0` | `ISC` |
| `@hookform/resolvers` | Runtime | `^5.2.1` | `5.9.2` | `MIT` |
| `class-variance-authority` | Runtime | `^0.7.1` | `0.7.1` | `Apache-2.0` |
| `clsx` | Runtime | `^2.1.1` | `2.1.1` | `MIT` |
| `tailwind-merge` | Runtime | `^3.3.1` | `3.7.2` | `MIT` |
| `autoprefixer` | Runtime | `^10.4.21` | `10.7.1` | `MIT` |
| `postcss` | Runtime | `^8.5.6` | `8.4.31` | `MIT` |
| `tsx` | Runtime | `^4.23.15` | `4.23.15` | `MIT` |
| `@firebase/eslint-plugin-security-rules` | Runtime | `^0.0.2` | `0.0.2` | `Apache-2.0` |
| `@firebase/rules-unit-testing` | Runtime | `^6.0.0` | `6.0.0` | `Apache-2.0` |
| `typescript` | Dev | `5.9.3` | `5.9.3` | `Apache-2.0` |
| `tailwindcss` / `@tailwindcss/postcss` | Dev | `4.1.11` | `4.1.11` | `MIT` |
| `@tailwindcss/typography` | Dev | `^0.5.19` | `0.5.20` | `MIT` |
| `tw-animate-css` | Dev | `^1.4.0` | `1.4.0` | `MIT` |
| `eslint` / `eslint-config-next` | Dev | `9.39.1` / `16.0.8` | `9.39.1` / `16.0.8` | `MIT` |
| `firebase-tools` | Dev | `^15.0.0` | `15.37.0` | `MIT` |
| `@types/node`, `@types/react`, `@types/react-dom` | Dev | `^20`, `^19`, `^19` | `20.19.43`, `19.3.3`, `19.3.0` | `MIT` |

### 2.2 Full Transitive Distribution (`992` Installed Packages)

* `MIT`: 719 · `Apache-2.0`: 157 · `ISC`: 56 · `BSD-3-Clause`: 24 · `BlueOak-1.0.0`: 11 · `BSD-2-Clause`: 11 · `MPL-2.0`: 3 · `CC0-1.0`: 2 · `LGPL-3.0-or-later`: 1 · `Python-2.0`: 1 · `CC-BY-4.0`: 1 · `public domain`: 1 · `(BSD-2-Clause OR MIT OR Apache-2.0)`: 1 · `0BSD`: 1 · `(MIT OR CC0-1.0)`: 1 · `BSD`: 1 · `UNKNOWN`: 1.

### 2.3 Transitive / Optional License Disclosures

1. **`@img/sharp-libvips-linux-x64@1.3.5` (`LGPL-3.0-or-later`):** Optional dynamically linked Linux native image optimization addon used by Next.js / `sharp` when present on Linux hosts. Do not statically bundle libvips into a single proprietary binary without observing LGPL dynamic-linking obligations.
2. **`valid-url@1.0.9` (`UNKNOWN`):** Transitive dependency inside the `firebase-tools` dev/CLI dependency tree (`devDependencies` only — not imported by runtime application routes).

---

## 3. Fonts, Icons & Media Provenance

* **Typography (`app/layout.tsx`):** `Cormorant Garamond`, `Plus Jakarta Sans`, and `JetBrains Mono` loaded via Google Fonts CDN (`https://fonts.googleapis.com`). Declared upstream font license: `SIL Open Font License 1.1` (`OFL-1.1`). Local font binaries are not bundled in the repository.
* **Icons:** Rendered solely through `lucide-react` (`ISC` license).
* **Raster & Icon Assets (`public/`):** Every image in `public/images/*.jpg` (10 hospitality images), `public/icon.svg`, `public/apple-touch-icon.png`, and PWA PNGs (`public/pwa-*.png`) is inventoried with exact byte size and SHA-256 hash in `ip-evidence/ASSET_PROVENANCE.md` and marked **`UNVERIFIED`** pending owner creation receipts, stock invoices, or AI prompt logs.
* **AI-Generated Code / Asset Disclosure:**
  * `@google/genai` (`^2.4.0`) is listed in `package.json` and configured via optional server-side `GEMINI_API_KEY` in `.env.example`, though primary hospitality workflows (`app/api/orders`, `app/api/reservations`, `app/api/bookings`, `app/api/payments/*`) are deterministic TypeScript/Firestore/Stripe modules.
  * Because `public/images/*.jpg` lack recorded photography shoots or stock licenses in the repository, buyers should treat sample visual media as placeholder editorial assets (potentially AI-generated or unverified stock) and swap them with brand-owned photography or freshly licensed media before commercial launch.
  * Captured verification screenshots (`public/images/demo/*.png` and `10-Assets/screenshots/*.png`) are newly generated directly from this running build.

---

## 4. Git History & Integrity Manifests

* **Git History Verification:** Running `git status` / `git log` inside the repository root returns `fatal: not a git repository` — **no `.git` directory or commit history is present in the workspace snapshot**. No commit SHAs, author logs, or contributor counts are fabricated here. Upon repository import for buyer handover, the seller should initialize a clean single-commit baseline (after escrow confirmation) or deliver the verified source bundle alongside `SHA256SUMS.txt` and `RELEASE_MANIFEST.json`.
* **Cryptographic Release Integrity:** Every distributable file inside `/WEBSITE-SALE-PACKAGE` (including `11-Source-Code`) has a verified SHA-256 digest recorded in:
  * `WEBSITE-SALE-PACKAGE/SHA256SUMS.txt`
  * `WEBSITE-SALE-PACKAGE/RELEASE_MANIFEST.json`

---

## 5. Transparent Sale Blockers & Pre-Closing Disclosures

Before marketing or transferring the asset as turnkey commercial software, address or explicitly disclose these six verified items:

1. **Unverified Image Provenance (`public/images/*`):** 15 raster/SVG assets are tagged `UNVERIFIED` in `ip-evidence/ASSET_PROVENANCE.md`. Buyer replacement recommended prior to public launch.
2. **Transitive Dependency Advisories (`security/DEPENDENCY_AUDIT.md`):** `bun audit` identifies **0 Critical**, **19 High**, **9 Moderate**, and **1 Low** advisories (concentrated in transitive `tar`, `postcss`, `glob`, `minimatch`, `@grpc/grpc-js` chains, largely via `firebase-tools`). Patch via lockfile update/overrides before commercial GA.
3. **Permissible-Use Allowlist vs Hospitality Copy (`legal/permissible-use-allowlist.json`):** The hospitality demo catalog includes wine/sommelier copy allowlisted in `legal/permissible-use-allowlist.json` (`1,127` entries) so permissible-use CI passes; confirm intended hospitality vs strict compliance policy alignment with buyer.
4. **No Git Commit Trail:** Workspace lacks `.git` history; rely on `SHA256SUMS.txt` and clean-environment build verification during escrow inspection.
5. **External Service Provisioning:** Seller Firebase/Stripe/Resend credentials are intentionally excluded. `/api/ready` reports `503` until buyer injects live project credentials.
6. **Legal Document Completion:** Seller/Buyer legal entity details (`[OWNER_LEGAL_NAME]`, `[JURISDICTION]`, `[CONTACT_EMAIL]`) remain template placeholders in `/LICENSE` and `/legal/*` until closing.
