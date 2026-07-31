-- Migration 010: Add age column to users table for pre-enrollment flow
-- The get-started form collects age; store it on the user record.

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS age INTEGER;

CREATE INDEX IF NOT EXISTS idx_users_age ON public.users(age);
