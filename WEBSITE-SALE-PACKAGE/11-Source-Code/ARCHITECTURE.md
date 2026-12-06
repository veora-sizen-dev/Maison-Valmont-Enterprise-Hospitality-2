# Architecture Overview — Feature-Sliced Design

## Layer Hierarchy

1. **`app/` (Next.js App Router)**: Thin route entry points (`page.tsx`, `layout.tsx`, `manifest.ts`, `sitemap.ts`, `not-found.tsx`, `error.tsx`) that compose widgets and features with streaming-ready client boundaries and JSON-LD SEO metadata.
2. **`widgets/`**: Composite layout modules (`GlobalShell`, `PublicHomeExperience`, `AdminConsoleWorkspace`, `AccountPortal`).
3. **`features/`**: Domain-isolated interactive capabilities (`dining`, `ordering`, `reservations`, `rooms`, `services`, `offers`, `content`, `location`, `admin`).
4. **`shared/`**: Cross-cutting infrastructure with zero dependency on upper layers:
   - `shared/config/`: Zod-validated environment configuration, feature flags, platform mode, and multi-branch definitions.
   - `shared/theme/`: Runtime CSS-variable design token engine supporting live white-labeling and dual Light/Dark modes.
   - `shared/i18n/`: Full LTR/RTL localization (`en`, `fr`, `ar`) and multi-currency FX conversion.
   - `shared/api/contracts/`: Zod runtime schemas and TypeScript domain types for 14 hospitality domains.
   - `shared/api/dal/`: Provider-agnostic `IRepository` contracts, normalized client cache, optimistic mutations, and `FieldMapper`.
   - `shared/api/resilience/`: Exponential backoff retry, circuit breaker, request deduplication, `AbortController` timeouts, ETag cache, idempotency keys, and offline mutation queue.
   - `shared/api/adapters/`: 12+ hot-swappable backend adapters (`Mock`, `REST`, `GraphQL`, `tRPC`, `Supabase`, `Firebase`, `Appwrite`, `PocketBase`, `Hasura`, `PostgREST`, `MongoDataApi`, `HeadlessCMS`, `Realtime`).
   - `shared/api/auth/` & `shared/api/rbac/`: OIDC/PKCE auth simulation, 14-role RBAC permission matrix, field-level PII masking, and audit trail.
   - `shared/api/payments/`: Pluggable payment provider interface with 3-D Secure challenge, split-bill, and VAT/FX invoices.

## Backend Independence

No UI component imports `fetch`, Supabase, Firebase, or GraphQL directly. Every component reads and mutates data through `useDomainQuery` / `useDomainMutation` backed by the active `DataProvider` in `AdapterRegistry`. Swapping from `mock` to `supabase` or `rest` requires changing `NEXT_PUBLIC_DATA_ADAPTER` or toggling the adapter inside `/admin`.
