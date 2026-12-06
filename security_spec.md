# Maison Valmont Enterprise Hospitality SaaS — Security Specification

## 1. Data Invariants (Enforced by `firestore.rules` & Server API Routes)
1. **Default-Deny Safety Net**: Every path not explicitly matched is denied (`match /{document=**} { allow read, write: if false; }`).
2. **Verified Identity & Zero Hardcoded Personal Identities**: All authenticated writes require `request.auth != null && request.auth.token.email_verified == true`. Users creating `/users/{userId}` can only assign non-privileged self-roles (`'customer'` or `'loyalty_member'`). Elevated access requires an authoritative `/admins/{uid}` record (`isAdmin()`, `isSuperAdmin()`).
3. **One-Time Cryptographic Tenant-Owner Bootstrap**: First-run platform administration is provisioned once via `POST /api/admin/bootstrap` gated by a timing-safe comparison against server-side `process.env.ADMIN_BOOTSTRAP_SECRET` and an atomic Firestore `system/bootstrap` creation lock (`existsPrecondition: false` + `!exists(/databases/$(database)/documents/system/bootstrap)` in `firestore.rules`). Zero personal emails are embedded in rules or source code.
4. **Strict PII Isolation (Split Collections)**: Guest email, phone, saved addresses, saved payment metadata, device sessions, and GDPR consent live exclusively in `/users_private/{userId}`, readable/writable ONLY by `isOwner(userId) || isAdmin()`.
5. **Immutable Ownership & Temporal Integrity**: Every user-owned document (`orders`, `table_reservations`, `room_bookings`, `payments`, `reviews`, `concierge_requests`, `concierge_threads`, `gift_vouchers`, `bundle_quotes`, `event_rsvps`, `contact_inquiries`, `job_applications`, `erasure_requests`) enforces `incoming().ownerUid == request.auth.uid` on create and `incoming().ownerUid == existing().ownerUid` on update, with `createdAt == request.time` enforced via server `REQUEST_TIME` field transforms and immutable `createdAt`.
6. **Terminal State Locking**: Once an `Order` reaches `completed` or `cancelled`, a `RoomBooking` reaches `checked_out` or `cancelled`, or a `TableReservation` reaches `completed` or `cancelled`, non-admin updates are strictly blocked.
7. **Double-Booking Prevention**: Nightly inventory locks in `availability_slots/{roomId}_{YYYYMMDD}` are created atomically alongside `/room_bookings/{id}` using Firestore commit preconditions (`existsPrecondition: false`).
8. **Strict Keys, Path Bounds & Trusted Origins**: Every single-document ID path variable enforces `^[a-zA-Z0-9_\-]+$` and `size() <= 128`. API routes enforce trusted origin checks (`verifyTrustedOrigin`), sliding-window rate limits, server-authoritative pricing against catalog records, Stripe webhook HMAC signature verification, and commercial license-key validation when enabled.

---

## 2. Adversarial Security Invariants Verified in Tests
1. **Identity Spoofing on Order Create**: Signed-in user `uid_attacker` creates `/orders/ord-999` with `ownerUid: "uid_victim"` -> Rejected by `incoming().ownerUid == request.auth.uid`.
2. **Unverified Email Bypass**: Token with `email_verified: false` -> Rejected by `request.auth.token.email_verified == true`.
3. **Privilege Self-Escalation on Profile Create/Update**: User writes `role: "super_admin"` or writes directly to `/admins/{uid}` -> Rejected by self-role allowlist (`['customer', 'loyalty_member']`) and admin-only `/admins/{id}` gate.
4. **Post-Bootstrap Reclaim Attack**: Second caller attempts to overwrite `/system/bootstrap` -> Rejected atomically by `allow update, delete: if false;` and `allow create: if ... && !exists(/databases/$(database)/documents/system/bootstrap)`.
5. **Shadow / Ghost Field Injection**: Undeclared keys on create or update -> Rejected by strict `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
6. **PII Cross-User Read Leak**: User `uid_a` queries `/users_private/uid_b` or unfiltered `/orders` -> Rejected by `isOwner(userId)` and `existing().ownerUid == request.auth.uid`.
7. **Path ID Poisoning**: Traversal IDs or >128 chars -> Rejected by `isValidId(id)`.
8. **Unbounded Payload / Denial-of-Wallet**: Oversized arrays or strings -> Rejected by `.size()` bounds matching `firebase-blueprint.json`.
9. **Value & Financial Tampering**: Negative or modified `totalCents` -> Rejected by non-negative schema checks, immutable financial fields on guest update, and server-side authoritative price recomputation in `/api/orders` and `/api/payments/intent`.
10. **Audit Log Forgery / Deletion**: Attempt to `update` or `delete` `/audit_logs/{logId}` -> Rejected by `allow update, delete: if false`.
11. **Menu / Offer / Settings Unauthorized Mutation**: Non-staff attempts catalog price or promo mutation -> Rejected by `isStaff()` / `isAdmin()`.
12. **Timestamp Tampering**: Forged `createdAt` or `updatedAt` mismatching `request.time` -> Rejected by `request.time` equality and immutability rules.
