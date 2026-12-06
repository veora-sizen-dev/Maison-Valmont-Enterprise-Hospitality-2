---
name: nextjs-app-router
description: >
  Implement or review Next.js App Router features including layouts, pages, Server
  and Client Components, caching, data fetching, Server Actions, Route Handlers,
  metadata, Proxy, and framework configuration in a TypeScript SaaS.
---

# Next.js App Router Workflow

Use this skill whenever changing framework behavior or `app/`, `next.config.*`, middleware/proxy, caching, metadata, or server/client boundaries.

## First: read version-matched documentation

1. Inspect the installed Next.js version.
2. Read the relevant document under `node_modules/next/dist/docs/`.
3. If missing, use the official Next.js docs for the installed version. Do not rely on remembered APIs.
4. Keep Next.js-managed `AGENTS.md` blocks intact.

## Implementation rules

- Use App Router unless the existing project has an approved Pages Router migration plan.
- Server Components by default. Put `'use client'` at the smallest interactive leaf.
- Never use `useEffect` to reproduce server data fetching that belongs on the server.
- Fetch data close to the server component that needs it, through the approved DAL/service boundary.
- Do not treat cache behavior as authorization. Ensure user-specific and tenant-specific data is not shared across request boundaries through unsafe caching.
- Be explicit about dynamic/request-time APIs and cache/revalidation requirements. Read the current version's caching docs before changing them.
- Use `loading.tsx`, `error.tsx`, `not-found.tsx`, and Suspense intentionally for meaningful loading and error UX.
- Use framework navigation primitives rather than hand-built navigation where appropriate.
- Keep route modules thin; delegate domain logic to feature/services.

## Server Actions and Route Handlers

Treat every Server Action and Route Handler as a public security boundary:

1. Parse and validate all user-controlled input server-side.
2. Resolve the authenticated principal from a trusted session.
3. Verify permission and tenant scope for this specific operation.
4. Enforce business invariants and idempotency.
5. Return minimal DTOs or stable error responses.
6. Add tests for unauthenticated, unauthorized, invalid, and success cases.

Do not rely on a layout, UI visibility, client-side form validation, or Proxy/middleware alone to enforce authorization.

## Performance and rendering

- Avoid unnecessary Client Component boundaries and large client bundles.
- Avoid sequential network requests when independent calls can run concurrently.
- Use Suspense and streaming when they improve meaningful user-perceived progress.
- Use Next.js image/font/metadata features according to current docs.
- Set caching and revalidation based on data sensitivity and freshness requirements, not guesswork.

## Verification

Run `typecheck`, `lint`, focused tests, and a production build. Test the actual affected routes in a browser, including empty, error, and permission cases. Review the installed Next.js docs for any version-sensitive behavior.
