import { requireUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';

export async function GET() {
  try {
    const ctx = await requireUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin, user } = ctx;

    const { rows } = await admin.query(
      `SELECT id, email, full_name, avatar_url, payment_status, is_verified
       FROM users
       WHERE id = $1`,
      [user.id]
    );

    if (rows.length === 0) return fail('User not found', 404);

    const data = rows[0];

    return ok({
      supabaseUserId: data.id,
      email: data.email,
      fullName: data.full_name,
      avatarUrl: data.avatar_url,
      paymentStatus: data.payment_status,
      isVerified: data.is_verified,
    });
  } catch (err) {
    console.error('Auth/me error:', err);
    return fail('Internal server error', 500);
  }
}