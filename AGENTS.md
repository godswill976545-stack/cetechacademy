# Project Brief: cetech-academy 
 
 ## Tech Stack 
 - **Frontend:** Next.js 15 (App Router) with TypeScript (utilizing `.tsx` and Tailwind CSS v4)
 - **Backend:** Next.js API Routes
  - **Database:** Neon (PostgreSQL)
 - **Email Service:** Resend
 - **Hosting:** Vercel 
 
 ## Rules & Conventions 
 - **Main Branch:** The official production branch is permanently set to `master`; all production-ready code must be merged to this branch only 
 - **Styling:** Implement all UI styling using Tailwind CSS v4. The primary CSS entry point is `src/styles/globals.css`.
 - **Architecture:** Everything lives under `src/`. Routes/API in `src/app/` (App Router); UI in `src/component/{elements,blocks,pages}`; shared layouts in `src/layout`; client data layer in `src/services` (axios + `services/api/*`), `src/hooks` (TanStack Query), `src/store` (Zustand), `src/utils` (yup schemas in `validationSchema.ts`); server-only helpers in `src/lib/server` and `src/providers` for the React Query/top-loader provider.
  - **Auth:** Authentication is **Clerk-only** (the new `@clerk/react` signals/future API — `signUp.password()`, `signUp.verifications.sendEmailCode()/verifyEmailCode()`, `signIn.password()`, `finalize({ navigate })`). There is NO custom OTP flow. The Clerk webhook (`/api/clerk-webhook`) provisions the Neon `users` row on `user.created`.
  - **Data access:** ALL privileged reads/writes go through `src/app/api/*` route handlers using a Neon connection pool (`@/lib/neon/server`) after resolving the Clerk user via `@/lib/server/auth` (`requireUser` / `requirePaidUser`). Do NOT query protected tables from client components — use the axios API service layer (`src/services/api/*`).
  - **Environment Variables:** Retrieve all local secrets and configuration values exclusively from the `.env.local` file; never hardcode API keys, credentials, or sensitive environment values directly in source code. Required env vars: `DATABASE_URL` (Neon connection string), `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `RESEND_API_KEY`, `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`. Set `NEXT_PUBLIC_SITE_URL` for correct SEO metadata/sitemap URLs.
 
  ## Database Structure
  - `migrations/neon_initial.sql` — Consolidated Neon-compatible schema (run in Neon SQL Editor)
  - `supabase/migrations/` — Legacy Supabase migration history (reference only)
  - `src/lib/neon/server.ts` — Neon connection pool (server-side only)
  - `src/app/api/` — Backend API endpoints (all DB access via Neon pool)
  - `src/lib/server/auth.ts` — Clerk user resolution + Neon query helpers
 
 ## Resend Configuration
 - Set `RESEND_API_KEY` in environment variables
 - OTP and contact emails are sent via Resend integration in API routes
 
 ## Deployment 
 - Any push to the `master` branch automatically triggers a full production build and deployment pipeline on Vercel; verify all code changes pass local testing before merging to `master` to avoid deployment failures 

 ## Architecture Decisions 
 - **Admin dashboard is in a separate repository.** This repo contains only the public marketing site and the student/staff portal. Do not add admin console views here. See `docs/adr/0001-admin-dashboard-separate-repo.md` for the rationale and repo split.

<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **cetechacademy** (529 symbols, 652 relationships, 4 execution flows). Use the GitNexus MCP tools to understand code, assess impact, and navigate safely.

> If any GitNexus tool warns the index is stale, run `npx gitnexus analyze` in terminal first.

## Always Do

- **MUST run impact analysis before editing any symbol.** Before modifying a function, class, or method, run `gitnexus_impact({target: "symbolName", direction: "upstream"})` and report the blast radius (direct callers, affected processes, risk level) to the user.
- **MUST run `gitnexus_detect_changes()` before committing** to verify your changes only affect expected symbols and execution flows.
- **MUST warn the user** if impact analysis returns HIGH or CRITICAL risk before proceeding with edits.
- When exploring unfamiliar code, use `gitnexus_query({query: "concept"})` to find execution flows instead of grepping. It returns process-grouped results ranked by relevance.
- When you need full context on a specific symbol — callers, callees, which execution flows it participates in — use `gitnexus_context({name: "symbolName"})`.

## Never Do

- NEVER edit a function, class, or method without first running `gitnexus_impact` on it.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis.
- NEVER rename symbols with find-and-replace — use `gitnexus_rename` which understands the call graph.
- NEVER commit changes without running `gitnexus_detect_changes()` to check affected scope.

## Resources

| Resource | Use for |
|----------|---------|
| `gitnexus://repo/cetechacademy/context` | Codebase overview, check index freshness |
| `gitnexus://repo/cetechacademy/clusters` | All functional areas |
| `gitnexus://repo/cetechacademy/processes` | All execution flows |
| `gitnexus://repo/cetechacademy/process/{name}` | Step-by-step execution trace |

## CLI

| Task | Read this skill file |
|------|---------------------|
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->
