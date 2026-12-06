# Reusable Google AI Studio Task Prompt

Copy and fill this prompt for a bounded engineering task.

```text
TASK
<Describe the user-visible outcome.>

ACCEPTANCE CRITERIA
- <Observable result 1>
- <Observable result 2>
- <Failure/permission case>

SCOPE
- Allowed files/areas: <paths>
- Preserve unchanged: <paths/contracts/behavior>
- Out of scope: <explicit non-goals>

CONSTRAINTS
- Read AGENTS.md and the relevant specialist skill first.
- Preserve Next.js App Router, TypeScript, package manager, lockfile, auth, and current architecture.
- Do not add providers/dependencies without a clear reason and decision record.
- Do not expose secrets or real customer data.
- Do not commit, push, deploy, migrate production, or create cloud resources.

IMPLEMENTATION
Inspect first, state a concise plan, make the smallest vertical change, add server-side validation and authorization, and handle loading/empty/error/unauthorized states.

VERIFICATION
Run the relevant lint, typecheck, focused tests, E2E checks, and production build. Include exact commands and honest results. If blocked by AI Studio preview limitations, verify with the regular Next.js toolchain and explain the distinction.

HANDOFF
Summarize changed files, behavior, tests, migration/env changes, risks, and owner decisions still required.
```
