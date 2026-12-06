# Environment and Developer Commands

This document is a contract to adapt to the actual repository. Do not invent an env var, provider, or command without implementing and documenting it.

## Runtime baseline

- Use a supported Node.js LTS release compatible with the installed Next.js version and hosting platform. Keep the chosen version in `.nvmrc`, `.node-version`, or toolchain config.
- Use exactly one package manager and commit its lockfile. Do not mix npm, pnpm, Yarn, or Bun lockfiles.
- Keep TypeScript `strict` enabled.

## Expected scripts

The repository should expose equivalent commands (names may differ by package manager):

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:e2e": "playwright test"
  }
}
```

Add the actual testing tools/configuration before adding scripts that reference them. Use the current Next.js-supported ESLint setup for the installed version. Do not copy this block over existing scripts; merge carefully.

## Example commands

For npm-based repositories:

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
npm run start
```

For pnpm-based repositories, use `pnpm install --frozen-lockfile` and the equivalent `pnpm run ...` commands. Adapt CI accordingly.

## Environment variable inventory

Maintain the real variable inventory below and `.env.example` together. Add only variables used by the application.

| Variable | Required in | Public? | Purpose / source |
|---|---|---:|---|
| `NODE_ENV` | runtime | No | Set by the runtime/toolchain. |
| `APP_BASE_URL` | server | No | Canonical absolute application URL; validate allowed host. |
| `DATABASE_URL` | server | No | Database connection string from secret manager. |
| `AUTH_*` | server | No | Provider-specific keys; document exact names after selection. |
| `BILLING_*` | server | No | Provider-specific secret and webhook key after selection. |
| `EMAIL_*` | server | No | Provider-specific API key after selection. |
| `STORAGE_*` | server | No | Server-side credentials/bucket configuration after selection. |
| `GEMINI_API_KEY` | server only, if Gemini features exist | No | Secret from runtime secret manager. Never expose to browser. |

`NEXT_PUBLIC_*` variables are public and must contain no secrets, private endpoints, or privileged values.

## Environment validation

Create one server-side environment schema that validates required variables at startup/build time as appropriate. Do not import server env modules into client components. Fail with a safe, actionable error that names the missing variable but never prints its value.

## Local secret handling

- Use `.env.local` for local development.
- Ensure `.env.local`, `.env.*.local`, service-account JSON, certificates, and private key files are ignored by Git.
- Keep `.env.example` values fake, such as `replace-with-local-value`.
- Never paste actual secrets in AI prompts or commit them.
