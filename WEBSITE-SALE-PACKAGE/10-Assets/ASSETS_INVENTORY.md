# 10 — Visual Media, Fonts & Screenshots Inventory

## 1. Application Visual Media (`public/`)

Sizes and SHA-256 hashes match `ip-evidence/ASSET_PROVENANCE.md`:

| Path | Type | Size (Bytes) | Provenance Status | Recommended Buyer Action |
| --- | --- | ---: | --- | --- |
| `public/images/hero-grand-hotel.jpg` | JPEG | 1,089,242 | `UNVERIFIED` | Replace with brand-owned property hero photo prior to launch |
| `public/images/suite-courtyard.jpg` | JPEG | 871,665 | `UNVERIFIED` | Replace with licensed photography |
| `public/images/suite-penthouse.jpg` | JPEG | 871,366 | `UNVERIFIED` | Replace with licensed photography |
| `public/images/dish-dessert.jpg` | JPEG | 860,270 | `UNVERIFIED` | Replace with licensed photography |
| `public/images/cocktail-sommelier.jpg` | JPEG | 856,881 | `UNVERIFIED` | Replace with licensed photography |
| `public/images/spa-thermal.jpg` | JPEG | 824,208 | `UNVERIFIED` | Replace with licensed photography |
| `public/images/chef-portrait.jpg` | JPEG | 815,983 | `UNVERIFIED` | Replace with licensed photography |
| `public/images/dining-signature.jpg` | JPEG | 795,857 | `UNVERIFIED` | Replace with licensed photography |
| `public/images/dish-celeriac.jpg` | JPEG | 773,524 | `UNVERIFIED` | Replace with licensed photography |
| `public/images/dish-turbot.jpg` | JPEG | 731,398 | `UNVERIFIED` | Replace with licensed photography |
| `public/icon.svg` | SVG | 348 | `UNVERIFIED` | Swap with acquirer brand emblem if rebranding |
| `public/apple-touch-icon.png` | PNG | 816 | `UNVERIFIED` | Swap alongside brand emblem |
| `public/pwa-192x192.png` | PNG | 893 | `UNVERIFIED` | Regenerate for buyer brand mark |
| `public/pwa-512x512.png` | PNG | 4,261 | `UNVERIFIED` | Regenerate for buyer brand mark |
| `public/pwa-maskable-512x512.png` | PNG | 4,734 | `UNVERIFIED` | Regenerate for buyer brand mark |
| `public/sw.js` | JS | 1,424 | Proprietary Repo Source | Transfers cleanly as workspace code |

*(Note: Duplicate sample image files inside `src/assets/images/` are omitted from `11-Source-Code` cleanly where unreferenced at runtime; see `ip-evidence/ASSET_PROVENANCE.md` for full workspace hashes.)*

---

## 2. Typography & Icon Libraries

* **Cormorant Garamond** (weights `500, 600, 700`) — Google Fonts CDN (`OFL-1.1`)
* **Plus Jakarta Sans** (weights `400, 500, 600, 700`) — Google Fonts CDN (`OFL-1.1`)
* **JetBrains Mono** (weights `400, 500`) — Google Fonts CDN (`OFL-1.1`)
* **Icons:** `lucide-react@^0.553.0` (`ISC` license)

---

## 3. Verified Live Screenshots (`10-Assets/screenshots/` & `public/images/demo/`)

Captured directly from the running `http://localhost:3000` application after Phase 2 fixes using headless Chromium (`playwright-cli`):

| File | Viewport | Route Captured | Displayed On `/buy` |
| --- | --- | --- | :---: |
| `01-home-desktop.png` | `1440x900` | `/` | Yes |
| `02-reservations-desktop.png` | `1440x900` | `/reservations` | Yes |
| `03-admin-desktop.png` | `1440x900` | `/admin` | Yes |
| `04-legal-desktop.png` | `1440x900` | `/legal` | Yes |
| `05-menu-desktop.png` | `1440x900` | `/menu` | Yes |
| `06-rooms-desktop.png` | `1440x900` | `/rooms` | Yes |
| `07-home-mobile.png` | `390x844` | `/` (Mobile) | Evidence Archive |
