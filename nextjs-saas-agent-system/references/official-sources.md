# Official Documentation and Source References

**Research snapshot:** 2026-12-05. Online documentation changes; check the live pages and the exact installed framework/provider version before acting.

## Next.js

1. **AI coding agents / AGENTS.md** — https://nextjs.org/docs/app/guides/ai-agents  
   Version-matched documentation bundled in `node_modules/next/dist/docs/`; root `AGENTS.md` instructions; preserve managed rules. This is the primary source for agent setup.
2. **App Router** — https://nextjs.org/docs/app  
   Server Components, layouts, routing, fetching, mutations, caching, and conventions.
3. **Installation and requirements** — https://nextjs.org/docs/app/getting-started/installation  
   Current setup, Node.js requirements, TypeScript and tooling.
4. **Data security** — https://nextjs.org/docs/app/guides/data-security  
   Recommends a server-only Data Access Layer for new projects, authorization checks, and minimal DTOs.
5. **Authentication** — https://nextjs.org/docs/app/guides/authentication  
   Authentication/session/authorization separation, auth libraries, DAL, and direct checks for Server Actions/Route Handlers.
6. **Production checklist** — https://nextjs.org/docs/app/guides/production-checklist  
   Production rendering, caching, security, accessibility, metadata, type safety, and performance checks.
7. **Testing overview** — https://nextjs.org/docs/app/guides/testing  
   Unit, component, integration, and E2E testing guidance.
8. **Vitest** — https://nextjs.org/docs/app/guides/testing/vitest  
   Unit testing setup and limitations for async Server Components.
9. **Playwright** — https://nextjs.org/docs/app/guides/testing/playwright  
   Browser E2E setup and CI guidance.
10. **Deployment** — https://nextjs.org/docs/app/getting-started/deploying  
    Node.js server, Docker, static export, and platform adapters; Node and Docker can support full Next.js features.

## Google AI Studio and Google Cloud

11. **Google AI Studio Build mode** — https://aistudio.google.com/docs/aistudio-build-mode  
    Build mode behavior, React-default web app, Node.js runtime, secrets, GitHub import/two-way sync, preview, ZIP and Cloud Run publishing. It does not explicitly guarantee full Next.js preview compatibility.
12. **Firebase App Hosting** — https://firebase.google.com/docs/app-hosting  
    GitHub-based deployments and preconfigured Next.js/Angular support.
13. **Firebase App Hosting framework/tooling support** — https://firebase.google.com/docs/app-hosting/frameworks-tooling  
    Check the current framework and Node.js compatibility matrix; active and preview support can differ.
14. **Deploy Next.js to Cloud Run** — https://docs.cloud.google.com/run/docs/quickstarts/frameworks/deploy-nextjs-service  
    Official Next.js source deployment quickstart.
15. **Cloud Run secrets** — https://docs.cloud.google.com/run/docs/configuring/services/secrets  
    Google recommends Secret Manager for API keys/passwords and documents IAM access and secret injection.

## Agent Skills format

16. **Next.js Agent Skills** — https://github.com/vercel/next.js/tree/canary/skills  
    Version-matched workflow skills and current directory.
17. **Agent Skill authoring guide** — https://github.com/vercel/next.js/blob/canary/.agents/skills/README.md  
    How to structure SKILL.md, metadata, triggers, and supporting files.
18. **Agent Skills repository move notice** — https://github.com/vercel-labs/next-skills  
    Notes that Next.js skills moved into the main Next.js repository and reference knowledge is now provided through bundled docs/agent rules.

## Use policy

- Prefer official documentation over blog posts and generated snippets.
- Confirm that a page applies to the installed version and the chosen provider's current support status.
- Do not assume support for a newer version from a page describing only older versions.
- Record meaningful provider and version choices in `docs/DECISIONS.md`.
