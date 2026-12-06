---
name: auth-and-authorization
description: >
  Implement or audit sign-in, sign-up, sessions, password reset, OAuth, roles,
  permissions, workspace membership, tenant access, and protected SaaS actions.
---

# Authentication and Authorization

Use when adding, changing, or reviewing identity, sessions, role checks, invitations, organizations, or account lifecycle.

## Non-negotiable model

Keep these separate:

- **Authentication**: who is the actor?
- **Session management**: is the actor's session valid and revocable?
- **Authorization**: may this actor perform this action on this resource?
- **Tenant scope**: which organization's data may this actor access?

Use the auth provider/library selected in `docs/DECISIONS.md`. Do not design custom password hashing, token signing, OAuth, recovery, or cryptographic protocols.

## Implementation procedure

1. Read the provider's official docs and the installed Next.js authentication guide.
2. Verify callback URLs, cookie/session configuration, logout/revocation, token refresh, account linking, and error behavior.
3. Create a single trusted server-side function for current principal/session resolution.
4. Centralize policy checks in server-side service/DAL helpers.
5. Model roles/permissions as explicit server-side policy, not UI labels or arbitrary client claims.
6. Check permissions on every read, mutation, export, webhook-triggered operation, and background job.
7. Make invitation acceptance, email verification, password reset, and account deletion single-use or idempotent as appropriate.
8. Add audit events for privileged actions without recording secrets or unnecessary personal data.

## Required test cases

- No session.
- Expired, revoked, malformed, or invalid session.
- Valid user with insufficient permission.
- Correct user and permission.
- User removed from workspace after a session was issued.
- Cross-tenant resource identifier supplied by a client.
- Admin-only route/action directly invoked without using the UI.

## Rules

- Hiding an element is not access control.
- A valid identity does not imply workspace membership or resource permission.
- Never trust client-supplied `userId`, `role`, `tenantId`, `plan`, or entitlement as authority.
- Ensure server actions and route handlers repeat their own permission checks.
- Prefer least privilege and short-lived, revocable sessions supported by the provider.
