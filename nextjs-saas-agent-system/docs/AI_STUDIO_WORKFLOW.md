# Google AI Studio Build Mode Workflow for a Next.js Repository

**Last reviewed:** 2026-12-05. Re-check the linked Google documentation because Build mode evolves.

## 1. What is documented today

Google AI Studio Build mode documents:

- Web-app generation with a React-default frontend and a Node.js server runtime.
- Server-side npm package support and a Secrets panel.
- GitHub import and two-way synchronization.
- Code editing, preview, ZIP export, and Cloud Run publishing.

It does **not** explicitly guarantee that every Next.js App Router project can be scaffolded, previewed, or deployed through the same Build-mode pipeline. Do not infer that from generic Node.js runtime or GitHub import support.

## 2. Recommended working model

**GitHub is the source of truth. Next.js CLI/CI is the execution truth. AI Studio is an assisted editing surface.**

1. Scaffold locally or in a compatible development environment:

   ```bash
   npx create-next-app@latest my-saas --yes
   cd my-saas
   ```

2. Verify the generated package scripts and lockfile. Run the app and a production build before introducing AI changes.
3. Add this instruction pack to the repository and commit it.
4. Push to a new or existing GitHub repository.
5. In AI Studio Build mode, use **Import from GitHub** or connect the repository in Settings → GitHub, if available for the account/workspace.
6. Ask AI Studio to inspect the repository without edits first.
7. Explicitly instruct it to read `AGENTS.md`, `SKILL.md`, and the relevant skill files.
8. Work in small changes and review the GitHub diff before accepting sync/merge changes.
9. Run actual Next.js commands locally and in CI.

## 3. First inspection prompt

```text
Do not edit any files yet. Inspect this GitHub repository and report:
1. Framework and exact Next.js/React/TypeScript versions.
2. Package manager and lockfile.
3. Available scripts and the commands that actually run.
4. Current route and feature structure.
5. Current data/auth/provider architecture.
6. Existing AGENTS.md, SKILL.md, and repository-specific rules.
7. Any incompatibility between this repository and the current AI Studio Build preview/runtime.
Read AGENTS.md first. Do not convert the project to Vite, plain React, or another framework. Do not make commits, pushes, deployments, migrations, or external changes.
Return a concise inventory and list unknowns. Do not guess.
```

## 4. Task execution prompt

Use `prompts/GOOGLE_AI_STUDIO_TASK_PROMPT.md`. Always include the exact acceptance criteria and protected files/areas.

## 5. If AI Studio preview fails

Do not “fix” the problem by replacing Next.js. Instead:

- Capture the actual error and exact command/runtime that failed.
- Check whether failure is due to preview integration, unsupported runtime assumptions, missing environment variables, Node version, package manager, or an application defect.
- Validate with the official Next.js toolchain outside AI Studio.
- Keep a distinction between “AI Studio preview unsupported/failed” and “Next.js app fails to build/run.”
- Continue editing through a compatible local IDE/terminal or another agent workflow while keeping GitHub synchronized.

## 6. Secrets and data

- Use AI Studio Secrets for appropriate server-side runtime secrets only. Do not put credentials in a prompt, source file, `.env.example`, or Git history.
- For Cloud Run, Google recommends Secret Manager for sensitive values. Use a runtime service identity with least privilege.
- Do not send real customer records or confidential data to model context unless explicitly approved.

## 7. Deploying

For an actual Next.js application, evaluate:

- Firebase App Hosting: documented preconfigured support for Next.js and GitHub integration. Check the active framework/Node version matrix and preview status before upgrades.
- Cloud Run: official Google Cloud Next.js quickstart and Docker/Node deployment path. Confirm environment variables, secrets, database networking, min/max instances, concurrency, session/caching behavior, and costs.

AI Studio's own publish flow may be convenient for apps generated in Build mode, but it should not be assumed to be a drop-in Next.js production deployment unless the exact project has passed build and runtime verification.

## 8. Acceptance checklist

- [ ] AI Studio imported the intended GitHub repository, not a new prototype.
- [ ] The Next.js framework, package manager, and lockfile remain intact.
- [ ] Agent read the project instructions and relevant skills.
- [ ] Diff is limited to the requested work.
- [ ] No secret or customer data entered prompts or Git.
- [ ] Local/CI lint, typecheck, tests, and build pass.
- [ ] Critical routes work in a real browser on the target runtime.
- [ ] No deployment or external write occurred without approval.
