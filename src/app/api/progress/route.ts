import { requirePaidUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';
import type { ProgressItem } from '@/services/api/progress/progress.types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  try {
    const ctx = await requirePaidUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin, user } = ctx;

    const { data, error } = await admin
      .from('user_progress')
      .select('lesson_id, completed, completed_at')
      .eq('user_id', user.id);

    if (error) return fail('Failed to load progress', 500);

    const items: ProgressItem[] = (data || []).map((p) => ({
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
    const { data: lesson } = await admin.from('lessons').select('id').eq('id', lessonId).single();
    if (!lesson) return fail('Lesson not found', 404);

    const completedAt = completed ? new Date().toISOString() : null;
    const { error } = await admin.from('user_progress').upsert(
      {
        user_id: user.id,
        lesson_id: lessonId,
        completed,
        completed_at: completedAt,
      },
      { onConflict: 'user_id, lesson_id' }
    );

    if (error) return fail('Failed to update progress', 500);

    const item: ProgressItem = { lessonId, completed, completedAt };
    return ok(item);
  } catch (err) {
    console.error('Progress POST error:', err);
    return fail('Failed to update progress', 500);
  }
}
