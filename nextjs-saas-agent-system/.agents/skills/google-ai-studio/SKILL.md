---
name: google-ai-studio
description: >
  Work on an existing Next.js TypeScript SaaS repository through Google AI Studio
  Build mode, GitHub import/sync, Antigravity Agent prompts, preview limitations,
  secret handling, and handoff to local Next.js verification.
---

# Google AI Studio + Next.js Workflow

Use this skill whenever Google AI Studio Build mode is the editing environment for a Next.js repository.

## Compatibility boundary

Current Google AI Studio Build mode documentation describes a React-default web frontend plus a Node.js server runtime, full-stack npm support, GitHub import/two-way sync, and Cloud Run publishing. It does not explicitly guarantee native Next.js scaffolding or complete support for the Next.js App Router in the hosted preview. Therefore:

- Do not treat AI Studio preview capability as a reason to change the framework.
- Do not replace `next`, `app/`, `next.config.*`, the package manager, or lockfile without a documented and approved migration.
- If the project fails to preview, preserve the repository and use local/CI Next.js verification. Report the preview limitation distinctly from an application bug.

## Safe workflow

1. Start with an existing, working Next.js repository created with `create-next-app` or an equivalent scaffold.
2. Commit `AGENTS.md`, `SKILL.md`, and required docs before linking the repository.
3. In AI Studio Build mode, use **Import from GitHub** or link the existing repository from Settings → GitHub, following the current UI.
4. First prompt the agent to inspect the repository and report its framework, Next.js version, package manager, scripts, architecture, and missing context. Do not ask it to edit yet.
5. Ask the agent to read `AGENTS.md`, this skill, `docs/ARCHITECTURE.md`, and the relevant specialist skill.
6. Make one scoped change per task. Require a plan, explicit file list, tests, and a final diff summary.
7. Review generated diffs before syncing. Pull/push changes only through the intended GitHub workflow and review merge conflicts carefully.
8. Run the Next.js project locally or in CI using the real package manager and scripts.

## Prompt contract

Use `prompts/GOOGLE_AI_STUDIO_MASTER_PROMPT.md` to establish project constraints. For each task include:

- exact user outcome and acceptance criteria;
- files/areas that may be changed;
- files/areas that must remain unchanged;
- data/auth/security implications;
- required tests and commands;
- explicit prohibition on framework conversion and secrets exposure.

## Secrets

Use the AI Studio Secrets panel only for secrets intended for that runtime. Use a separate secret manager for local, CI, staging, and production environments as appropriate. Never type a real credential into the chat prompt or commit it to GitHub. AI Studio's automatic Gemini key setup is not a general secrets-management solution for every provider or deployment.

## Deployment

Do not assume AI Studio's one-click app publishing pipeline is the correct production deployment for the Next.js app. Evaluate Firebase App Hosting or Cloud Run using official Next.js support documentation. Verify Node/framework version compatibility, environment variables, build behavior, custom domains, data connectivity, logs, cost, and rollback before release.

## Verification

The authoritative checks are the repository's Next.js lint/typecheck/test/build commands and browser E2E tests. A successful AI Studio prompt response or preview is not a substitute for them.
