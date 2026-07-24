import { auth } from '@clerk/nextjs/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface AuthedUser {
  id: string;
  email: string;
  payment_status: string;
  is_verified: boolean;
  role: string;
  student_code: string | null;
  full_name: string;
}

export interface AuthContext {
  admin: SupabaseClient;
  user: AuthedUser;
  clerkId: string;
}

export interface AuthFailure {
  error: string;
  status: number;
}

export function isAuthFailure(v: AuthContext | AuthFailure): v is AuthFailure {
  return (v as AuthFailure).error !== undefined;
}

/** Resolve the current Clerk session to our Supabase user record (service-role). */
export async function requireUser(): Promise<AuthContext | AuthFailure> {
  const { userId } = await auth();
  if (!userId) return { error: 'Unauthorized', status: 401 };

  const admin = createAdminClient();
  const { data: user, error } = await admin
    .from('users')
    .select('id, email, payment_status, is_verified, role, student_code, full_name')
    .eq('clerk_id', userId)
    .single();

  if (error || !user) return { error: 'User not found', status: 404 };
  return { admin, user: user as AuthedUser, clerkId: userId };
}

/** Same as requireUser, but also enforces an active paid enrollment. */
export async function requirePaidUser(): Promise<AuthContext | AuthFailure> {
  const ctx = await requireUser();
  if (isAuthFailure(ctx)) return ctx;
  if (ctx.user.payment_status !== 'paid') {
    return { error: 'Payment required to access this content', status: 402 };
  }
  return ctx;
}
