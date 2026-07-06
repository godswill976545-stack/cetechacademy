import { requirePaidUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';
import type { Course, Unit, Lesson, LessonType } from '@/services/api/course/course.types';

export async function GET() {
  try {
    const ctx = await requirePaidUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin } = ctx;

    // Most recent course (single-course model for now).
    const { data: latest } = await admin
      .from('courses')
      .select('id')
      .order('created_at', { ascending: false })
      .limit(1);

    const courseId = latest?.[0]?.id;
    if (!courseId) return ok<Course | null>(null);

    const { data, error } = await admin
      .from('courses')
      .select(
        `id, title, description,
         units ( id, title, order_index,
           lessons ( id, title, type, duration, youtube_id, description, order_index )
         )`
      )
      .eq('id', courseId)
      .order('order_index', { referencedTable: 'units', ascending: true })
      .single();

    if (error || !data) return ok<Course | null>(null);

    const course: Course = {
      id: data.id,
      title: data.title,
      description: data.description ?? null,
      units: ((data.units as unknown[]) || [])
        .map((u): Unit => {
          const unit = u as {
            id: string;
            title: string;
            order_index: number;
            lessons?: unknown[];
          };
          return {
            id: unit.id,
            title: unit.title,
            orderIndex: unit.order_index,
            lessons: (unit.lessons || [])
              .map((l): Lesson => {
                const lesson = l as {
                  id: string;
                  title: string;
                  type?: string;
                  duration?: string;
                  youtube_id?: string;
                  description?: string;
                  order_index: number;
                };
                return {
                  id: lesson.id,
                  title: lesson.title,
                  type: (lesson.type as LessonType) || 'video',
                  duration: lesson.duration ?? null,
                  youtubeId: lesson.youtube_id ?? null,
                  description: lesson.description ?? null,
                  orderIndex: lesson.order_index,
                };
              })
              .sort((a, b) => a.orderIndex - b.orderIndex),
          };
        })
        .sort((a, b) => a.orderIndex - b.orderIndex),
    };

    return ok(course);
  } catch (err) {
    console.error('Courses route error:', err);
    return fail('Failed to load course', 500);
  }
}
