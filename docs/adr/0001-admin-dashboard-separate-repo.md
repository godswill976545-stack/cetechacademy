# ADR 0001: Admin Dashboard in a Separate Repository

**Status:** Accepted  
**Date:** 2026-07-15  
**Owner:** Joseph / Trouve Tech  
**Scope:** CeTech Academy v1 Architecture

---

## Context

The PRD (§8 Technical Architecture) initially considered a monorepo approach using Turborepo/pnpm, with the marketing site, student/staff portal, and admin console all living in one repository.

After review, the team decided that the **admin dashboard surface should be decoupled** from the public/student-facing application. This ADR records that decision and its consequences so all future agents and contributors work from the same assumption.

## Decision

The admin dashboard will be maintained in a **separate repository**, not in a monorepo with the public marketing website and the student/staff portal.

### Repository split

| Repository | Surface | Primary users |
|---|---|---|
| `cetech-academy` (this repo) | Public marketing site, student portal, staff portal | Visitors, applicants, students, staff |
| `cetech-academy-admin` | Admin console + super-admin console | Admins, super admins |
| Shared backend | NestJS API + Supabase Postgres/Storage | Both repositories consume the same API |

## Rationale

- **Decoupled release cadence:** Admin features can ship independently of public-site changes.
- **Reduced bundle complexity:** The learner-facing app does not carry admin UI dependencies, heavy data tables, or dashboard libraries.
- **Clearer ownership:** Admin tooling often evolves on a different timeline and can be worked on by a separate stream.
- **Security posture:** Keeping privileged interfaces in a distinct deploy reduces the blast radius of public-site changes.

## Consequences

### Positive
- Smaller, focused repositories.
- Public/student app stays lightweight.
- Admin repo can choose tooling optimized for dashboards (e.g., heavier table/chart libraries) without impacting learner UX.

### Negative / Mitigations
- **Shared contracts must stay in sync.** DTOs, Zod schemas, and API types need a single source of truth.
  - *Mitigation:* Generate the typed client from the NestJS OpenAPI spec, or publish a shared `@cetech/contracts` package consumed by both repos.
- **Authentication must work across both repos.** Both apps authenticate via the same Clerk/Supabase identity layer.
  - *Mitigation:* Use the same auth provider configuration and API middleware in both repositories.
- **Local development now requires two repos** if working on cross-cutting features.
  - *Mitigation:* Document the local setup in each repo's `AGENTS.md` / `README.md`.

## Current State of This Repository

This repository (`cetech-academy`) currently contains:

- Next.js 15 App Router marketing site (`src/app/page.tsx`, `src/app/about/page.tsx`, etc.)
- Student/staff portal (`src/app/portal`, `src/component/pages/PortalPage.tsx`)
- Next.js API route handlers used by the public/student surfaces (`src/app/api/*`)
- Supabase migrations and client configurations (`supabase/`, `src/lib/supabase/`)
- Clerk authentication and webhook handling (`src/proxy.ts`, `src/app/api/clerk-webhook/`)

It does **not** contain admin views. Any future admin dashboard work should be directed to the separate admin repository, not added here.

## Related Documents

- `PRODUCT.md` — Product overview
- `CLAUDE.md` / `AGENTS.md` — Agent instructions for this repo
- PRD §8 — Technical Architecture (monorepo approach superseded by this ADR)
