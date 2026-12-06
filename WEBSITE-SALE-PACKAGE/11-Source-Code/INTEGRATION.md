# Backend & Database Integration Guide

## 1. Connecting a Generic REST or GraphQL Backend

1. Set `NEXT_PUBLIC_DATA_ADAPTER="rest"` (or `"graphql"`) in `.env.local`.
2. Configure `NEXT_PUBLIC_API_BASE_URL` or `NEXT_PUBLIC_GRAPHQL_ENDPOINT`.
3. Ensure your API conforms to `contracts/openapi.yaml` or `contracts/graphql-schema.graphql`.
4. If your backend uses different column names (e.g., `unit_price_cents` instead of `priceCents`), update the mapping rules in `shared/api/dal/field-mapper.ts` or edit them live inside `/admin` -> **Integrations & DAL**.

## 2. Connecting Supabase (PostgreSQL + Realtime)

1. Run `contracts/database-blueprint.sql` in your Supabase SQL Editor to create all tables, indexes, RLS policies, and seed branches.
2. Set `NEXT_PUBLIC_DATA_ADAPTER="supabase"`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. `SupabaseAdapter` maps repository queries to PostgREST endpoints (`/rest/v1/<table>`) with `apikey` and `Authorization: Bearer` headers plus RLS `X-Tenant-Id` context.

## 3. Connecting Firebase / Firestore

1. Create collections matching the 14 domains (`menu_items`, `orders`, `table_reservations`, `rooms`, `room_bookings`, `offers`, `reviews`, etc.).
2. Set `NEXT_PUBLIC_DATA_ADAPTER="firebase"` and `NEXT_PUBLIC_FIREBASE_PROJECT_ID`.
3. `FirebaseAdapter` translates DAL repository calls into Firestore REST/document operations and normalizes `fields` maps through `FieldMapper`.

## 4. Adapting Custom Schemas (Strapi, Directus, Sanity, Hasura, Appwrite, PocketBase, MongoDB)

Select the corresponding adapter ID in `AdapterRegistry` (`strapi`, `directus`, `sanity`, `hasura`, `postgrest`, `appwrite`, `pocketbase`, `mongodb`) and verify contract compatibility using the built-in **Adapter Contract Test Runner** in `/admin`.
