-- ============================================================
-- CeTech Academy - 008: Admin Panel Tables
-- ============================================================
-- Creates the tables required by the admin console
-- (cetech-academy-admin repo) per the PRD data model.
--
-- Safe to run multiple times (idempotent). Run this in the
-- Supabase SQL Editor once.
-- ============================================================

-- -----------------------------------------------------------
-- 1. EXTEND THE users TABLE WITH ROLE / TRACK / STUDENT-CODE
-- -----------------------------------------------------------
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'STUDENT';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS assigned_tracks JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS student_code TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS declared_track TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS declared_level TEXT;

-- Index for fast student-code lookups
CREATE INDEX IF NOT EXISTS idx_users_student_code ON public.users(student_code);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);

-- -----------------------------------------------------------
-- 2. tracks  (the 6 disciplines)
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.tracks ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------
-- 3. cohorts  (max 30 students per cohort)
-- -----------------------------------------------------------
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

ALTER TABLE public.cohorts ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_cohorts_track_id ON public.cohorts(track_id);
CREATE INDEX IF NOT EXISTS idx_cohorts_status ON public.cohorts(status);

-- -----------------------------------------------------------
-- 4. applications  (pre-enrollment funnel)
--    APPLIED -> ASSESSMENT_SCHEDULED -> ASSESSED -> OFFER -> ENROLLED -> ACTIVE
--    (or FAILED / REJECTED)
-- -----------------------------------------------------------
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

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_track_id ON public.applications(track_id);
CREATE INDEX IF NOT EXISTS idx_applications_cohort_id ON public.applications(cohort_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);

-- -----------------------------------------------------------
-- 5. staff_assignments  (M:N between staff users and tracks)
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.staff_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  track_id UUID NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'TUTOR',
  assigned_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(staff_user_id, track_id)
);

ALTER TABLE public.staff_assignments ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------
-- 6. invoices
-- -----------------------------------------------------------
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

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_invoices_student_id ON public.invoices(student_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(status);

-- -----------------------------------------------------------
-- 7. ledger_entries  (append-only money history)
-- -----------------------------------------------------------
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

ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_ledger_invoice_id ON public.ledger_entries(invoice_id);
CREATE INDEX IF NOT EXISTS idx_ledger_student_id ON public.ledger_entries(student_id);

-- -----------------------------------------------------------
-- 8. audit_log  (append-only)
-- -----------------------------------------------------------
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

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON public.audit_log(actor_id);

-- -----------------------------------------------------------
-- 9. admin_settings  (single-row key/value config)
-- -----------------------------------------------------------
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

ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------
-- 10. SEED DATA
-- -----------------------------------------------------------

-- 6 tracks from the PRD
INSERT INTO public.tracks (name, slug, description)
VALUES
  ('UI/UX Design',              'uiux',       'User interface and experience design'),
  ('Software/Web Engineering',  'webeng',     'Full-stack web development'),
  ('Graphic/Brand Identity',    'graphic',    'Visual communication and branding'),
  ('Growth Marketing',          'growth',     'Digital marketing and growth strategy'),
  ('Data Science',              'datascience','Data analysis and machine learning'),
  ('AI & Automation',           'ai',         'Artificial intelligence and automation')
ON CONFLICT (name) DO NOTHING;

-- One default admin_settings row (so GET /admin/settings has data)
INSERT INTO public.admin_settings (portal_access, audit_log_retention, allow_admin_refunds)
SELECT 'first', true, false
WHERE NOT EXISTS (SELECT 1 FROM public.admin_settings);

-- Done. The service_role (used by the admin panel) bypasses RLS,
-- so no additional policies are needed for admin reads/writes.
