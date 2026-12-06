# 06 — System Architecture & Mermaid Diagrams

## 1. End-to-End Platform Architecture (Mermaid)

```mermaid
flowchart TB
  subgraph Client["Presentation & App Router (app/, features/, widgets/)"]
    Public["Public Storefront Routes<br/>/, /menu, /reservations, /rooms, /services, /offers, /about, /events, /location"]
    Sale["Acquisition & Sandbox<br/>/buy &amp; /demo (Read-Only Noindex)"]
    Portals["Protected Portals<br/>/account (GDPR) &amp; /admin (KDS, Room Rack, RBAC)"]
  end

  subgraph Server["Next.js Server Route Handlers (app/api/*)"]
    AuthGuard["verifyBearerToken() + verifyTrustedOrigin() + checkServerRateLimit()"]
    CoreApi["orders · reservations · bookings · menus · rooms · offers · inquiries · gdpr"]
    BillingApi["payments/intent · payments/webhook · admin/bootstrap · health · ready · telemetry"]
  end

  subgraph DAL["Data Abstraction Layer (shared/api/)"]
    Provider["PlatformDataProvider"]
    FbAdapter["firebase-adapter.ts (Primary Live DB)"]
    MockAdapter["mock-adapter.ts (Seeded Offline Sandbox)"]
    ExtAdapter["external-adapters.ts (REST/SQL Connectors)"]
  end

  subgraph Cloud["Cloud Infrastructure & Security Contracts"]
    Firebase["Firebase Auth (Email + Google OAuth) &amp; Cloud Firestore (997-line firestore.rules)"]
    Stripe["Stripe PaymentIntents &amp; Signed Webhooks"]
    Resend["Resend Email (Optional)"]
    Contracts["contracts/database-blueprint.sql · openapi.yaml · graphql-schema.graphql"]
  end

  Public --> Provider
  Sale --> MockAdapter
  Portals --> AuthGuard
  AuthGuard --> CoreApi
  AuthGuard --> BillingApi
  Provider --> FbAdapter
  Provider --> MockAdapter
  Provider --> ExtAdapter
  CoreApi --> Firebase
  BillingApi --> Firebase
  BillingApi --> Stripe
  CoreApi --> Resend
  FbAdapter --> Firebase
```

---

## 2. Server-Authoritative Checkout & Zero-Trust Bootstrap Flow

```mermaid
sequenceDiagram
  autonumber
  participant Guest as Guest Browser (/menu or /rooms)
  participant API as POST /api/payments/intent
  participant DB as Cloud Firestore
  participant Stripe as Stripe API
  participant Hook as POST /api/payments/webhook

  Guest->>API: Submit item IDs, room/dates, promoCode
  API->>API: verifyTrustedOrigin() &amp; rate limit &amp; Zod validate
  API->>DB: Read authoritative prices (menu_items, rooms, offers)
  API->>API: calculateOrderTotals() on server
  API->>Stripe: Create PaymentIntent (server amountCents)
  Stripe-->>API: clientSecret + intentId
  API-->>Guest: Return clientSecret + verified breakdown
  Stripe->>Hook: Signed webhook (stripe-signature)
  Hook->>DB: Idempotently log webhook_events &amp; update order/booking
```

---

## 3. Data & Contract Inventory
* `firestore.rules` (997 lines) — Default-deny rule engine enforced at Firestore edge.
* `firestore.indexes.json` — Composite query index definitions.
* `contracts/database-blueprint.sql` (204 lines) — PostgreSQL relational mirror blueprint.
* `contracts/erd.md` (31 lines), `contracts/openapi.yaml` (242 lines), `contracts/graphql-schema.graphql` (90 lines).
