import { requirePaidUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';
import type { ProgressItem } from '@/services/api/progress/progress.types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  try {
    const ctx = await requirePaidUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin, user } = ctx;

    const { rows } = await admin.query(
      `SELECT lesson_id, completed, completed_at
       FROM user_progress
       WHERE user_id = $1`,
      [user.id]
    );

    const items: ProgressItem[] = (rows || []).map((p) => ({
      lessonId: p.lesson_id,
      completed: !!p.completed,
      completedAt: p.completed_at ?? null,
    }));
    return ok(items);
  } catch (err) {
    console.error('Progress GET error:', err);
    return fail('Failed to load progress', 500);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requirePaidUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin, user } = ctx;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return fail('Invalid request body', 400);
    }

    const { lessonId, completed } = (body || {}) as { lessonId?: unknown; completed?: unknown };
    if (typeof lessonId !== 'string' || !UUID_RE.test(lessonId)) {
      return fail('Invalid lessonId', 400);
    }
    if (typeof completed !== 'boolean') {
      return fail('Invalid completed flag', 400);
    }

    // Ensure the lesson exists (prevents writing progress for arbitrary ids).
    const lessonResult = await admin.query('SELECT id FROM lessons WHERE id = $1', [lessonId]);
    if (lessonResult.rows.length === 0) return fail('Lesson not found', 404);

    const completedAt = completed ? new Date().toISOString() : null;

    await admin.query(
      `INSERT INTO user_progress (user_id, lesson_id, completed, completed_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET
         completed = EXCLUDED.completed,
         completed_at = EXCLUDED.completed_at`,
      [user.id, lessonId, completed, completedAt]
    );

    const item: ProgressItem = { lessonId, completed, completedAt };
    return ok(item);
  } catch (err) {
    console.error('Progress POST error:', err);
    return fail('Failed to update progress', 500);
  }
}