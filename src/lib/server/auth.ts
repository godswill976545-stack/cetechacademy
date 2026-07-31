import { auth } from '@clerk/nextjs/server';
import { getPool } from '@/lib/neon/server';
import type { Pool } from 'pg';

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
  admin: Pool;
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

/** Resolve the current Clerk session to our user record (service-level access via Neon). */
export async function requireUser(): Promise<AuthContext | AuthFailure> {
  const { userId } = await auth();
  if (!userId) return { error: 'Unauthorized', status: 401 };

  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT id, email, payment_status, is_verified, role, student_code, full_name
     FROM users
     WHERE clerk_id = $1`,
    [userId]
  );

  if (rows.length === 0) return { error: 'User not found', status: 404 };

  const user = rows[0] as AuthedUser;
  return { admin: pool, user, clerkId: userId };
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