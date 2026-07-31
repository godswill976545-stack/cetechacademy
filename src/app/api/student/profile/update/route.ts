import { requireUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';

/** Only these fields may be edited by the student. */
const ALLOWED_FIELDS = ['full_name', 'avatar_url'] as const;

export async function POST(req: Request) {
  try {
    const ctx = await requireUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin, user } = ctx;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return fail('Invalid request body', 400);
    }

    const updates = (body || {}) as Record<string, unknown>;

    // Filter to only allowed fields
    const safeUpdates: Record<string, string> = {};
    for (const field of ALLOWED_FIELDS) {
      if (field in updates && typeof updates[field] === 'string') {
        safeUpdates[field] = updates[field] as string;
      }
    }

    if (Object.keys(safeUpdates).length === 0) {
      return fail('No valid fields to update', 400);
    }

    const now = new Date().toISOString();

    // Build dynamic UPDATE query
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    for (const field of ALLOWED_FIELDS) {
      if (field in safeUpdates) {
        setClauses.push(`${field} = $${paramIndex}`);
        values.push(safeUpdates[field]);
        paramIndex++;
      }
    }

    setClauses.push(`updated_at = $${paramIndex}`);
    values.push(now);
    paramIndex++;

    values.push(user.id);

    const result = await admin.query(
      `UPDATE users SET ${setClauses.join(', ')} WHERE id = $${paramIndex}`,
      values
    );

    if (result.rowCount === 0) {
      return fail('User not found', 404);
    }

    return ok({ message: 'Profile updated successfully' });
  } catch (err) {
    console.error('Student profile update error:', err);
    return fail('Internal server error', 500);
  }
}