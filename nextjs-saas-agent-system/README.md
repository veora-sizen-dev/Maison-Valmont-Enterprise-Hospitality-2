# Next.js SaaS Global Agent System

A GitHub-ready instruction and skill pack for building, maintaining, securing, testing, and deploying a production-oriented SaaS application with **Next.js App Router + TypeScript**, using **Google AI Studio Build mode** as an AI-assisted workspace.

## What is included

- `AGENTS.md`: always-on project engineering contract.
- `SKILL.md`: entry point for the complete SaaS engineering workflow.
- `.agents/skills/`: focused, task-triggered skills for architecture, Next.js, data, authentication, security, billing, tests, AI Studio, and deployment.
- `docs/`: architecture, decisions, data model, security, environment, operations, deployment, and Google AI Studio workflow.
- `checklists/`: bootstrap, feature delivery, security, release, and incident response.
- `prompts/`: a master Google AI Studio prompt and a reusable task prompt.
- `.github/workflows/ci.yml`: starter CI workflow for npm-based repositories.
- `references/official-sources.md`: official documentation links used to build this pack.

## Important compatibility note: Google AI Studio and Next.js

Google AI Studio Build mode currently documents a React-default web-app frontend with a Node.js server runtime, GitHub import/two-way sync, and Cloud Run publishing. Its documentation does **not** explicitly guarantee native Next.js scaffolding or complete Next.js preview support. Do not let an agent silently replace a Next.js repository with Vite, a plain React SPA, or another framework to make an AI Studio preview work.

Recommended workflow:

1. Create or maintain the real Next.js application with `create-next-app` and the normal Node.js toolchain.
2. Commit the project and this instruction pack to GitHub.
3. Import/link the GitHub repository from AI Studio Build mode if the current workspace accepts it.
4. Tell the agent to read `AGENTS.md`, this `README.md`, and relevant skill files before editing.
5. Validate the actual project using its package manager and Next.js scripts. Treat local/CI results as authoritative if AI Studio preview cannot run the Next.js server.
6. Deploy Next.js to a compatible Node.js host. Google Cloud Run and Firebase App Hosting have official Next.js deployment guidance; choose after validating framework/runtime compatibility and cost.

AI Studio's documented ability to import and sync GitHub does not itself prove that every Next.js feature is supported by its in-browser preview. See `docs/AI_STUDIO_WORKFLOW.md`.

## Install into an existing GitHub repository

Copy these paths into the root of the target repository, preserving the directory structure:

```text
AGENTS.md
SKILL.md
.agents/skills/
docs/
references/
checklists/
templates/
prompts/
.github/workflows/ci.yml
```

Do not overwrite existing project files blindly. Merge the `AGENTS.md` rules with existing instructions, preserve project-specific decisions, and adapt the CI workflow to the repository's package manager and scripts.

## First-time setup

1. Read `AGENTS.md` and `docs/DECISIONS.md`.
2. Complete `checklists/PROJECT_BOOTSTRAP.md`.
3. Record selected database, auth, billing, email, storage, hosting, and package-manager providers in `docs/DECISIONS.md` before implementing integrations.
4. Create `.env.example` from `docs/ENVIRONMENT.md` using placeholders only. Never add real credentials.
5. Ensure the repository has the commands listed in `docs/ENVIRONMENT.md` and `checklists/PROJECT_BOOTSTRAP.md`.
6. Open a feature branch, implement a vertical slice, and complete `checklists/FEATURE_DELIVERY.md`.

## Baseline technical posture

- Next.js App Router; TypeScript strict mode.
- Server Components by default. Add Client Components only for necessary interaction.
- A modular monolith unless measured constraints justify separate services.
- Server-only Data Access Layer (DAL), authorization at every data/mutation boundary, and minimal DTOs.
- PostgreSQL is the preferred relational database candidate; ORM and hosting remain explicit architecture decisions.
- External auth provider/library; do not invent cryptography or session protocols.
- Provider adapters for billing, email, file storage, analytics, and background jobs.
- Zod or an equivalent runtime schema validator at trust boundaries.
- Unit/integration tests plus browser-level E2E coverage for critical journeys.
- CI must pass type checking, linting, tests, and production build before merge.

These are engineering defaults, not a claim that any particular third-party provider is already selected or configured.

## Using the skills

Read the matching `.agents/skills/<skill-name>/SKILL.md` when the task fits its description. If the AI environment does not automatically discover Agent Skills, explicitly include the relevant files in the prompt/context. `AGENTS.md` remains the canonical always-on contract.

## License and adaptation

This package is an original project-instruction template. Third-party documentation is linked, not bundled. Choose and comply with the licenses of all dependencies and copied starter code used in the actual SaaS.
