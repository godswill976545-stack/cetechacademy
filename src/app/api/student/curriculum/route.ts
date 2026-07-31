import { requirePaidUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';

export interface CurriculumLesson {
  id: string;
  title: string;
  type: string;
  duration: string | null;
  orderIndex: number;
  completed: boolean;
  completedAt: string | null;
  locked: boolean;
  isCurrent: boolean;
}

export interface CurriculumModule {
  id: string;
  title: string;
  orderIndex: number;
  lessons: CurriculumLesson[];
}

export interface CurriculumData {
  modules: CurriculumModule[];
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  currentLessonId: string | null;
}

export async function GET() {
  try {
    const ctx = await requirePaidUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin, user } = ctx;

    // Fetch the latest course (single-course model)
    const latestResult = await admin.query(
      `SELECT id FROM courses ORDER BY created_at DESC LIMIT 1`
    );
    const courseId = latestResult.rows[0]?.id;

    if (!courseId) {
      return ok<CurriculumData>({
        modules: [],
        totalLessons: 0,
        completedLessons: 0,
        progressPercent: 0,
        currentLessonId: null,
      });
    }

    // Fetch course with nested units and lessons via JOINs
    // Units ordered by order_index, lessons ordered by order_index within each unit
    const courseResult = await admin.query(
      `SELECT c.id, u.id AS unit_id, u.title AS unit_title, u.order_index AS unit_order,
              l.id AS lesson_id, l.title AS lesson_title, l.type AS lesson_type,
              l.duration AS lesson_duration, l.order_index AS lesson_order
       FROM courses c
       JOIN units u ON u.course_id = c.id
       JOIN lessons l ON l.unit_id = u.id
       WHERE c.id = $1
       ORDER BY u.order_index ASC, l.order_index ASC`,
      [courseId]
    );

    if (courseResult.rows.length === 0) {
      return ok<CurriculumData>({
        modules: [],
        totalLessons: 0,
        completedLessons: 0,
        progressPercent: 0,
        currentLessonId: null,
      });
    }

    // Fetch all user progress for this course's lessons
    const allLessonIds: string[] = courseResult.rows.map(r => r.lesson_id);
    const uniqueLessonIds = [...new Set(allLessonIds)];

    let progressMap: Record<string, { completed: boolean; completedAt: string | null }> = {};
    if (uniqueLessonIds.length > 0) {
      const progressResult = await admin.query(
        `SELECT lesson_id, completed, completed_at
         FROM user_progress
         WHERE user_id = $1 AND lesson_id = ANY($2)`,
        [user.id, uniqueLessonIds]
      );

      for (const p of progressResult.rows) {
        progressMap[p.lesson_id] = {
          completed: !!p.completed,
          completedAt: p.completed_at ?? null,
        };
      }
    }

    // Build flat ordered lesson list for locking logic
    const flatLessons: { id: string; unitIndex: number; lessonIndex: number }[] = [];
    const unitsMap: Record<string, { id: string; title: string; order_index: number; lessons: { id: string; title: string; type: string; duration: string | null; order_index: number }[] }> = {};

    // Group by unit (already ordered by unit_index ASC, lesson_order ASC)
    let unitOrder = 0;
    let lastUnitId: string | null = null;

    for (const row of courseResult.rows) {
      const unitId = row.unit_id;
      if (unitId !== lastUnitId) {
        unitOrder++;
        lastUnitId = unitId;
        unitsMap[unitId] = {
          id: unitId,
          title: row.unit_title,
          order_index: row.unit_order,
          lessons: [],
        };
      }
      const lessonOrder = unitsMap[unitId].lessons.length;
      unitsMap[unitId].lessons.push({
        id: row.lesson_id,
        title: row.lesson_title,
        type: row.lesson_type || 'video',
        duration: row.lesson_duration ?? null,
        order_index: row.lesson_order,
      });
      flatLessons.push({ id: row.lesson_id, unitIndex: unitOrder - 1, lessonIndex: lessonOrder });
    }

    // Sequential locking: a lesson is unlocked only if all previous lessons are completed
    let currentLessonId: string | null = null;
    const lessonStates: Record<string, { locked: boolean; isCurrent: boolean }> = {};

    for (const flat of flatLessons) {
      const prog = progressMap[flat.id];
      const allPreviousComplete = flatLessons
        .filter((fl) =>
          fl.unitIndex < flat.unitIndex ||
          (fl.unitIndex === flat.unitIndex && fl.lessonIndex < flat.lessonIndex)
        )
        .every((fl) => progressMap[fl.id]?.completed);

      const isComplete = prog?.completed ?? false;
      const locked = !allPreviousComplete && !isComplete;
      const isCurrent = allPreviousComplete && !isComplete;

      lessonStates[flat.id] = { locked, isCurrent };

      if (isCurrent && !currentLessonId) {
        currentLessonId = flat.id;
      }
    }

    // Build final curriculum structure
    let totalLessons = 0;
    let completedLessons = 0;

    const sortedUnits = Object.values(unitsMap).sort((a, b) => a.order_index - b.order_index);

    const modules: CurriculumModule[] = sortedUnits.map((unit) => {
      const lessons: CurriculumLesson[] = unit.lessons
        .sort((a, b) => a.order_index - b.order_index)
        .map((lesson) => {
          const prog = progressMap[lesson.id];
          const state = lessonStates[lesson.id] || { locked: true, isCurrent: false };

          totalLessons++;
          if (prog?.completed) completedLessons++;

          return {
            id: lesson.id,
            title: lesson.title,
            type: lesson.type,
            duration: lesson.duration,
            orderIndex: lesson.order_index,
            completed: prog?.completed ?? false,
            completedAt: prog?.completedAt ?? null,
            locked: state.locked,
            isCurrent: state.isCurrent,
          };
        });

      return {
        id: unit.id,
        title: unit.title,
        orderIndex: unit.order_index,
        lessons,
      };
    });

    const progressPercent = totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

    return ok<CurriculumData>({
      modules,
      totalLessons,
      completedLessons,
      progressPercent,
      currentLessonId,
    });
  } catch (err) {
    console.error('Curriculum route error:', err);
    return fail('Internal server error', 500);
  }
}