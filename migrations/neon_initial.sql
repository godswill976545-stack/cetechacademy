-- ============================================================
-- CeTech Academy - Neon Schema (Consolidated Migration)
-- ============================================================
-- Run this ENTIRE file in the Neon SQL Editor.
-- It combines all migrations from supabase/migrations/ with
-- Supabase-specific parts removed (auth.uid(), auth.role(),
-- auth.users references, RLS policies).
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. CORE TABLES  (from 000_full_setup.sql + 001_init.sql)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  full_name TEXT DEFAULT '',
  avatar_url TEXT,
  payment_status TEXT DEFAULT 'unpaid',
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.verification_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  price NUMERIC,
  thumbnail_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT,
  mux_playback_id TEXT,
  youtube_id TEXT,
  duration TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  content_markdown TEXT,
  type TEXT DEFAULT 'video',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  paystack_reference TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.user_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed BOOLEAN DEFAULT false,
  last_watched_position NUMERIC,
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  passing_score INTEGER DEFAULT 70,
  time_limit_minutes INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type TEXT DEFAULT 'mcq',
  options JSONB,
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.question_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quiz_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  passed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  video_timestamp NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title TEXT,
  video_timestamp NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ,
  max_points INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.assignment_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  submission_url TEXT,
  content TEXT,
  score INTEGER,
  feedback TEXT,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, assignment_id)
);

-- ============================================================
-- 2. COLUMNS ADDED BY MIGRATIONS 002-010 (consolidated)
-- ============================================================

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'STUDENT';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS assigned_tracks JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS student_code TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS declared_track TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS declared_level TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS clerk_id TEXT UNIQUE;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS age INTEGER;

-- ============================================================
-- 3. INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_student_code ON public.users(student_code);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON public.users(clerk_id);
CREATE INDEX IF NOT EXISTS idx_users_age ON public.users(age);
CREATE INDEX IF NOT EXISTS idx_verification_codes_user_id ON public.verification_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_verification_codes_code ON public.verification_codes(code);
CREATE INDEX IF NOT EXISTS idx_courses_created ON public.courses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_units_course_id ON public.units(course_id);
CREATE INDEX IF NOT EXISTS idx_units_order ON public.units(order_index);
CREATE INDEX IF NOT EXISTS idx_lessons_unit_id ON public.lessons(unit_id);
CREATE INDEX IF NOT EXISTS idx_lessons_order ON public.lessons(order_index);
CREATE INDEX IF NOT EXISTS idx_enrollments_user_id ON public.enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON public.enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON public.user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_lesson_id ON public.user_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_lesson_id ON public.quizzes(lesson_id);
CREATE INDEX IF NOT EXISTS idx_questions_quiz_id ON public.questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_questions_order ON public.questions(order_index);
CREATE INDEX IF NOT EXISTS idx_quiz_results_user_id ON public.quiz_results(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_quiz_id ON public.quiz_results(quiz_id);
CREATE INDEX IF NOT EXISTS idx_user_notes_user_id ON public.user_notes(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notes_lesson_id ON public.user_notes(lesson_id);
CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user_id ON public.user_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_user_bookmarks_lesson_id ON public.user_bookmarks(lesson_id);
CREATE INDEX IF NOT EXISTS idx_assignments_lesson_id ON public.assignments(lesson_id);
CREATE INDEX IF NOT EXISTS idx_assignment_submissions_user_id ON public.assignment_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_assignment_submissions_assignment_id ON public.assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_question_answers_question_id ON public.question_answers(question_id);

-- ============================================================
-- 4. ADMIN PANEL TABLES (from 008_admin_panel_tables.sql)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cohorts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  track_id UUID REFERENCES public.tracks(id) ON DELETE SET NULL,
  capacity INTEGER DEFAULT 30,
  enrolled INTEGER DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'PLANNING',
  assessment_date DATE,
  assessment_time TIME,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cohorts_track_id ON public.cohorts(track_id);
CREATE INDEX IF NOT EXISTS idx_cohorts_status ON public.cohorts(status);

CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  track_id UUID REFERENCES public.tracks(id) ON DELETE SET NULL,
  cohort_id UUID REFERENCES public.cohorts(id) ON DELETE SET NULL,
  declared_level TEXT,
  status TEXT DEFAULT 'APPLIED',
  assessment_slot_id TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_track_id ON public.applications(track_id);
CREATE INDEX IF NOT EXISTS idx_applications_cohort_id ON public.applications(cohort_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);

CREATE TABLE IF NOT EXISTS public.staff_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'TUTOR',
  assigned_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(staff_user_id, track_id)
);

CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  cohort_id UUID REFERENCES public.cohorts(id) ON DELETE SET NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'NGN',
  due_date DATE,
  status TEXT DEFAULT 'PENDING',
  paystack_reference TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  paid_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_invoices_student_id ON public.invoices(student_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(status);

CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'NGN',
  type TEXT NOT NULL DEFAULT 'TUITION',
  provider TEXT,
  provider_reference TEXT,
  recorded_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ledger_invoice_id ON public.ledger_entries(invoice_id);
CREATE INDEX IF NOT EXISTS idx_ledger_student_id ON public.ledger_entries(student_id);

CREATE TABLE IF NOT EXISTS public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  target_id TEXT,
  before JSONB,
  after JSONB,
  ip TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON public.audit_log(actor_id);

CREATE TABLE IF NOT EXISTS public.admin_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portal_access TEXT DEFAULT 'first',
  audit_log_retention BOOLEAN DEFAULT true,
  allow_admin_refunds BOOLEAN DEFAULT false,
  payment_providers JSONB DEFAULT '{}'::jsonb,
  email_providers JSONB DEFAULT '[]'::jsonb,
  course_access_policy TEXT DEFAULT 'enrollment_based',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 5. ADMIN AUTH TABLES (from 009_custom_admin_auth.sql)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.admin_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'TUTOR', 'SUPER_ADMIN')),
  invited_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  token TEXT UNIQUE NOT NULL,
  assigned_tracks JSONB DEFAULT '[]'::jsonb,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_invitations_token ON public.admin_invitations(token);
CREATE INDEX IF NOT EXISTS idx_admin_invitations_email ON public.admin_invitations(email);

CREATE TABLE IF NOT EXISTS public.admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  refresh_token TEXT UNIQUE NOT NULL,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_user_id ON public.admin_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_refresh_token ON public.admin_sessions(refresh_token);

-- ============================================================
-- 6. SECURITY LOGS TABLE (from 004_security_tracking.sql, without RLS policy)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.security_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier TEXT NOT NULL,
  event_type TEXT NOT NULL,
  ip_address TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_logs_identifier_type ON public.security_logs(identifier, event_type, created_at);

-- ============================================================
-- 7. SEED DATA — TRACKS (from 008)
-- ============================================================

INSERT INTO public.tracks (name, slug, description)
VALUES
  ('UI/UX Design',              'uiux',       'User interface and experience design'),
  ('Software/Web Engineering',  'webeng',     'Full-stack web development'),
  ('Graphic/Brand Identity',    'graphic',    'Visual communication and branding'),
  ('Growth Marketing',          'growth',     'Digital marketing and growth strategy'),
  ('Data Science',              'datascience','Data analysis and machine learning'),
  ('AI & Automation',           'ai',         'Artificial intelligence and automation')
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- 8. SEED DATA — ADMIN SETTINGS (from 008)
-- ============================================================

INSERT INTO public.admin_settings (portal_access, audit_log_retention, allow_admin_refunds)
SELECT 'first', true, false
WHERE NOT EXISTS (SELECT 1 FROM public.admin_settings);

-- ============================================================
-- 9. SEED DATA — COURSE + QUIZ QUESTIONS (from 000 + 003)
-- ============================================================

INSERT INTO public.courses (id, title, description, price, created_at)
SELECT gen_random_uuid(), 'UI/UX Design Masterclass', 'Learn how to map immersive digital interfaces.', 0, now()
WHERE NOT EXISTS (SELECT 1 FROM public.courses WHERE title = 'UI/UX Design Masterclass');

DO $$
DECLARE
  v_course_id UUID;
  v_unit_id UUID;
  v_lesson1_id UUID;
  v_quiz_id UUID;
BEGIN
  SELECT id INTO v_course_id FROM public.courses WHERE title = 'UI/UX Design Masterclass' LIMIT 1;

  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.units WHERE course_id = v_course_id AND title = 'UNIT 1: INTRODUCTION') THEN
    INSERT INTO public.units (id, course_id, title, order_index, created_at)
    VALUES (gen_random_uuid(), v_course_id, 'UNIT 1: INTRODUCTION', 1, now())
    RETURNING id INTO v_unit_id;

    INSERT INTO public.lessons (id, unit_id, title, description, video_url, youtube_id, duration, order_index, type, created_at)
    VALUES
      (gen_random_uuid(), v_unit_id, '1.1 What is User Experience?', 'An introduction to the fundamental concepts of User Experience design.', 'https://www.w3schools.com/html/mov_bbb.mp4', 'SRec6L7TbRE', '15 mins', 1, 'video', now()),
      (gen_random_uuid(), v_unit_id, '1.2 Design Thinking Process', 'Understanding the 5 stages of design thinking: Empathize, Define, Ideate, Prototype, Test.', 'https://www.w3schools.com/html/mov_bbb.mp4', 'UBVVV0GvK18', '22 mins', 2, 'video', now()),
      (gen_random_uuid(), v_unit_id, '1.3 Wireframing Basics', 'How to sketch out your digital interfaces quickly and effectively.', 'https://www.w3schools.com/html/mov_bbb.mp4', 's3BjaX3xrOA', '18 mins', 3, 'video', now());

    SELECT id INTO v_lesson1_id FROM public.lessons WHERE unit_id = v_unit_id ORDER BY order_index LIMIT 1;

    IF v_lesson1_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.quizzes WHERE lesson_id = v_lesson1_id AND title = 'UI/UX Fundamentals') THEN
      INSERT INTO public.quizzes (id, lesson_id, title, passing_score, created_at)
      VALUES (gen_random_uuid(), v_lesson1_id, 'UI/UX Fundamentals', 70, now())
      RETURNING id INTO v_quiz_id;

      -- Insert questions + correct answers atomically via CTE
      WITH inserted AS (
        INSERT INTO public.questions (id, quiz_id, question_text, question_type, options, order_index)
        VALUES
          (gen_random_uuid(), v_quiz_id, 'What does UX stand for?', 'mcq', '["User Experience", "User Experiment", "Universal Experience", "User Extension"]', 1),
          (gen_random_uuid(), v_quiz_id, 'Which of these is NOT a primary design principle?', 'mcq', '["Contrast", "Repetition", "Entropy", "Proximity"]', 2),
          (gen_random_uuid(), v_quiz_id, 'What is the first stage of the Design Thinking process?', 'mcq', '["Ideate", "Define", "Prototype", "Empathize"]', 3),
          (gen_random_uuid(), v_quiz_id, 'What is a "Wireframe" in UI design?', 'mcq', '["A high-fidelity mockup", "A low-fidelity structural sketch", "A final coded version", "A user testing report"]', 4),
          (gen_random_uuid(), v_quiz_id, 'Which tool is most commonly used for collaborative UI design?', 'mcq', '["Adobe Photoshop", "Figma", "Microsoft Word", "Notepad++"]', 5)
        RETURNING id, order_index
      )
      INSERT INTO public.question_answers (question_id, correct_answer)
      SELECT i.id, a.correct_answer
      FROM inserted i
      JOIN (VALUES (1, '0'), (2, '2'), (3, '3'), (4, '1'), (5, '1'))
           AS a(ord, correct_answer) ON a.ord = i.order_index;
    END IF;
  END IF;
END $$;