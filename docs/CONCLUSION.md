# CeTech Academy — Student Portal Build: Conclusion

## Date: July 24, 2026

---

## What We Set Out To Do

Build a complete **student portal** for CeTech Academy according to the PRD specifications, covering student profile/identity (F3), billing/payments (F4), curriculum/course outline (F5), LMS with sequential locking and quizzes (F6), content protection with watermarking (F9), and an application status page for applicants (F2.3).

---

## What Was Built

### New Files Created: 25+ files, ~2,850 lines of code

#### API Routes (6 new endpoints)

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/student/profile` | GET | Fetch student profile with role, student_code, track, cohort, application status |
| `/api/student/profile/update` | POST | Update allowed fields (name, avatar) with field whitelist for security |
| `/api/student/invoices` | GET | Fetch invoices with cohort names, amount, status, due dates |
| `/api/student/curriculum` | GET | Module tree with sequential locking (completed previous + quiz passed to unlock next) |
| `/api/quiz/questions` | GET | Quiz questions WITHOUT correct answers — server-side grading only |
| `/api/lessons/content` | GET | Lesson content with sequential lock check + rate limiting for scraping detection |

#### Page Components (5 new pages)

| Page | PRD Ref | Features |
|------|---------|----------|
| `StudentProfilePage.tsx` | F3.1-F3.4 | Digital ID card, editable name/avatar, role/track/cohort display, quick stats |
| `BillingPage.tsx` | F4.1, F4.5-F4.7 | Invoice list with summary cards, currency formatting, payment policy |
| `LessonViewer.tsx` | F6.1-F6.3, F9 | Lesson content, quiz with server-side grading, content protection |
| `ApplicationStatusPage.tsx` | F2.3 | Step-by-step progress for applicants (APPLIED → ACTIVE flow) |
| `PortalPage.tsx` (rewrite) | F5-F6 | Tabbed navigation: Learn, Profile, Billing with progress bar |

#### Supporting Components

| Component | Purpose |
|-----------|---------|
| `CurriculumSidebar.tsx` | Module/lesson tree with expand/collapse, completion/locked/current states |
| `WatermarkOverlay.tsx` | F9.2: Repeating grid of student name + ID + timestamp (updates every minute) |
| `ContentProtection.tsx` | F9.1: Disables text selection, copy, right-click, drag |

#### Infrastructure

| File | Purpose |
|------|---------|
| `student-store.ts` | Zustand store for portal navigation (activeTab, selectedLesson, sidebar) |
| `rate-limit.ts` | In-memory rate limiter with scraping detection (30 req/min, 10 lessons/min) |
| 5 React Query hooks | `useStudentProfile`, `useStudentInvoices`, `useStudentCurriculum`, `useQuizQuestions`, `useLessonContent` |
| `student.types.ts` | TypeScript interfaces for all student portal data |
| API client functions | `getStudentProfile`, `updateStudentProfile`, `getStudentInvoices`, `getStudentCurriculum` |

#### Database

| Migration | Purpose |
|-----------|---------|
| `008_admin_panel_tables.sql` | Admin panel database schema |
| `009_custom_admin_auth.sql` | Custom admin authentication setup |

---

## Critical Bugs Fixed

### 1. All Pages Return 404 (The Showstopper)

**Symptom:** Every single page — `/`, `/login`, `/about`, `/portal` — returned 404. The home page was completely broken.

**Root Causes (3 separate issues compounding):**

1. **Empty `app/` directory at project root** — Leftover from the old custom OTP flow (contained only empty subdirectories: `api/login/`, `api/register/`, `api/send-otp/`, `api/verify-otp/`). Next.js 16 detected this root-level `app/` directory and used it instead of `src/app/`, so none of the actual pages were found. **Fix: Deleted the empty `app/` directory.**

2. **Both `src/middleware.ts` AND `src/proxy.ts` existed** — Next.js 16 deprecated the `middleware.ts` convention in favor of `proxy.ts`. Having both files caused a fatal crash: *"Both middleware file and proxy file are detected. Please use proxy.ts only."* The original `src/proxy.ts` was the correct file all along. **Fix: Deleted `src/middleware.ts`.**

3. **Missing `node_modules`** — `@tanstack/react-query` and `nextjs-toploader` were not installed, causing the root `layout.tsx` import chain to fail silently (layout imports QueryProvider, which imports these packages). **Fix: Ran `npm install`.**

### 2. TypeScript Errors (7+ errors fixed during build)

- `CurriculumLesson` type mismatch in forEach/map — fixed with explicit type annotations
- `mod` implicitly has 'any' type in CurriculumSidebar — added `CurriculumModule` annotation
- `inv`/`sum`/`invoice` implicitly 'any' in BillingPage — added explicit callback types
- `l`/`p` implicitly 'any' in LessonViewer — added type annotations
- `useClerk.getState()` doesn't exist — fixed to use `useClerk()` hook properly
- Missing `passingScore` in resetQuiz state — added the field
- `unit_id` doesn't exist on lesson select — added to Supabase query fields

---

## Architecture Summary

```
Browser (no Supabase session under Clerk)
  ↓
Next.js API Routes (src/app/api/*)
  ↓  uses service-role admin client
  ↓  resolves Clerk user via @/lib/server/auth
Supabase PostgreSQL (RLS deny-by-default after migration 007)
```

- **Auth:** Clerk-only (password-based, no OTP)
- **Data access:** ALL privileged reads/writes through API routes (browser can't query Supabase directly)
- **Quiz grading:** Server-side only — `option.is_correct` never sent to client
- **Sequential locking:** Enforced server-side — must complete previous lesson + pass quiz to unlock next
- **Content protection:** Watermark overlay + anti-copy/disable selection (client-side) + rate limiting (server-side)

---

## How to Test

1. The app deploys automatically to Vercel on push to `master`
2. Locally: `npm run dev` → http://localhost:3000
3. **Sign up** at `/signup` (Clerk handles authentication)
4. The Clerk webhook provisions your Supabase `users` row automatically
5. **Visit `/portal`** for the student portal (Learn, Profile, Billing tabs)
6. **Visit `/status`** for application status tracking

---

## Statistics

| Metric | Value |
|--------|-------|
| New files created | 25+ |
| Lines of code added | ~2,850 |
| API endpoints added | 6 |
| Page components added | 5 |
| TypeScript errors fixed | 7+ |
| Critical bugs fixed | 3 (root causes of 404) |
| PRD requirements covered | F2.3, F3, F4, F5, F6, F9 |
