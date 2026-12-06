# Entity Relationship Diagram (ERD) — Maison Valmont Hospitality Platform

```mermaid
erDiagram
    TENANTS ||--o{ BRANCHES : operates
    TENANTS ||--o{ USERS : registers
    BRANCHES ||--o{ MENU_ITEMS : serves
    BRANCHES ||--o{ DINING_TABLES : arranges
    BRANCHES ||--o{ ROOMS : houses
    BRANCHES ||--o{ ORDERS : fulfills
    BRANCHES ||--o{ TABLE_RESERVATIONS : books
    BRANCHES ||--o{ ROOM_BOOKINGS : hosts
    BRANCHES ||--o{ REVIEWS : receives
    USERS ||--o{ ORDERS : places
    USERS ||--o{ ROOM_BOOKINGS : reserves
    DINING_TABLES ||--o{ TABLE_RESERVATIONS : assigned_to
    ROOMS ||--o{ ROOM_BOOKINGS : allocated_to
    TENANTS ||--o{ OFFERS : publishes
    TENANTS ||--o{ AUDIT_LOGS : tracks
```

## Relation Matrix

| Parent Entity | Child Entity | Cardinality | Cascade / Constraint |
| --- | --- | --- | --- |
| `tenants` | `branches` | 1:N | `ON DELETE CASCADE`, tenant-scoped routing |
| `branches` | `menu_items` | 1:N | Indexed on `(branch_id, category, available)` |
| `branches` | `orders` | 1:N | Unique `idempotency_key` for offline sync |
| `dining_tables` | `table_reservations` | 1:N | Nullable for waitlist entries |
| `rooms` | `room_bookings` | 1:N | Date-overlap index `(room_id, check_in, check_out)` |
| `tenants` | `audit_logs` | 1:N | Append-only RBAC event ledger |
