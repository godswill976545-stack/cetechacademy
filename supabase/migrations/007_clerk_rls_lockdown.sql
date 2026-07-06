-- ============================================================
-- CeTech Academy - 007: Clerk-only RLS lockdown (deny-by-default)
-- ============================================================
-- The application authenticates users via Clerk, NOT Supabase Auth.
-- The browser Supabase client uses the anon key with no Supabase session,
-- so `auth.uid()` is always NULL and the previous auth.uid()-based policies
-- never matched real users. All privileged reads/writes now flow through
-- server-side Next.js route handlers using the SERVICE ROLE key, which
-- bypasses RLS entirely.
--
-- Strategy: keep RLS ENABLED on every table and remove all anon/authenticated
-- policies. With RLS enabled and no permissive policy, the anon/authenticated
-- roles are denied by default; only the service role (server) can read/write.
-- Safe to run multiple times.
-- ============================================================

-- users
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Service role can insert users" ON public.users;

-- verification_codes (legacy custom-OTP table; no longer written by the app)
DROP POLICY IF EXISTS "Users can view own verification codes" ON public.verification_codes;
DROP POLICY IF EXISTS "Users can delete own verification codes" ON public.verification_codes;

-- course content (was publicly readable; now served through the paid-gated API)
DROP POLICY IF EXISTS "Courses are publicly readable" ON public.courses;
DROP POLICY IF EXISTS "Units are publicly readable" ON public.units;
DROP POLICY IF EXISTS "Lessons are publicly readable" ON public.lessons;
DROP POLICY IF EXISTS "Quizzes are publicly readable" ON public.quizzes;
DROP POLICY IF EXISTS "Questions are publicly readable" ON public.questions;
DROP POLICY IF EXISTS "Assignments are publicly readable" ON public.assignments;

-- enrollments
DROP POLICY IF EXISTS "Users can view own enrollments" ON public.enrollments;

-- user_progress
DROP POLICY IF EXISTS "Users can view own progress" ON public.user_progress;
DROP POLICY IF EXISTS "Users can insert own progress" ON public.user_progress;
DROP POLICY IF EXISTS "Users can update own progress" ON public.user_progress;

-- quiz_results
DROP POLICY IF EXISTS "Users can view own quiz results" ON public.quiz_results;
DROP POLICY IF EXISTS "Users can insert own quiz results" ON public.quiz_results;

-- user_notes
DROP POLICY IF EXISTS "Users can view own notes" ON public.user_notes;
DROP POLICY IF EXISTS "Users can insert own notes" ON public.user_notes;
DROP POLICY IF EXISTS "Users can update own notes" ON public.user_notes;
DROP POLICY IF EXISTS "Users can delete own notes" ON public.user_notes;

-- user_bookmarks
DROP POLICY IF EXISTS "Users can view own bookmarks" ON public.user_bookmarks;
DROP POLICY IF EXISTS "Users can insert own bookmarks" ON public.user_bookmarks;
DROP POLICY IF EXISTS "Users can delete own bookmarks" ON public.user_bookmarks;

-- assignment_submissions
DROP POLICY IF EXISTS "Users can view own submissions" ON public.assignment_submissions;
DROP POLICY IF EXISTS "Users can insert own submissions" ON public.assignment_submissions;

-- Re-assert RLS is enabled everywhere (deny-by-default for non-service roles).
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;

-- security_logs keeps its service-role-only policy from migration 004.
