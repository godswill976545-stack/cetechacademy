import { requirePaidUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';
import type { Course, Unit, Lesson, LessonType } from '@/services/api/course/course.types';

export async function GET() {
  try {
    const ctx = await requirePaidUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin } = ctx;

    // Most recent course (single-course model for now)
    const latestResult = await admin.query(
      `SELECT id FROM courses ORDER BY created_at DESC LIMIT 1`
    );
    const courseId = latestResult.rows[0]?.id;

    if (!courseId) return ok<Course | null>(null);

    // Fetch course with nested units and lessons via JOINs
    const courseResult = await admin.query(
      `SELECT c.id, c.title, c.description,
              u.id AS unit_id, u.title AS unit_title, u.order_index AS unit_order,
              l.id AS lesson_id, l.title AS lesson_title, l.type AS lesson_type,
              l.duration AS lesson_duration, l.youtube_id, l.description AS lesson_description, l.order_index AS lesson_order
       FROM courses c
       JOIN units u ON u.course_id = c.id
       JOIN lessons l ON l.unit_id = u.id
       WHERE c.id = $1
       ORDER BY u.order_index ASC, l.order_index ASC`,
      [courseId]
    );

    if (courseResult.rows.length === 0) return ok<Course | null>(null);

    // Reconstruct nested structure
    const unitsMap: Record<string, Unit> = {};

    for (const row of courseResult.rows) {
      const unitId = row.unit_id;
      if (!unitsMap[unitId]) {
        unitsMap[unitId] = {
          id: unitId,
          title: row.unit_title,
          orderIndex: row.unit_order,
          lessons: [],
        };
      }
      unitsMap[unitId].lessons.push({
        id: row.lesson_id,
        title: row.lesson_title,
        type: (row.lesson_type as LessonType) || 'video',
        duration: row.lesson_duration ?? null,
        youtubeId: row.youtube_id ?? null,
        description: row.lesson_description ?? null,
        orderIndex: row.lesson_order,
      });
    }

    const course: Course = {
      id: courseResult.rows[0].id,
      title: courseResult.rows[0].title,
      description: courseResult.rows[0].description ?? null,
      units: Object.values(unitsMap)
        .map((unit) => ({
          ...unit,
          lessons: unit.lessons.sort((a, b) => a.orderIndex - b.orderIndex),
        }))
        .sort((a, b) => a.orderIndex - b.orderIndex),
    };

    return ok(course);
  } catch (err) {
    console.error('Courses route error:', err);
    return fail('Failed to load course', 500);
  }
}