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

    // Fetch the latest course with nested units and lessons
    const { data: latest } = await admin
      .from('courses')
      .select('id')
      .order('created_at', { ascending: false })
      .limit(1);

    const courseId = latest?.[0]?.id;
    if (!courseId) {
      return ok<CurriculumData>({
        modules: [],
        totalLessons: 0,
        completedLessons: 0,
        progressPercent: 0,
        currentLessonId: null,
      });
    }

    const { data: course, error: courseError } = await admin
      .from('courses')
      .select(`
        id,
        units ( id, title, order_index,
          lessons ( id, title, type, duration, order_index )
        )
      `)
      .eq('id', courseId)
      .order('order_index', { referencedTable: 'units', ascending: true })
      .single();

    if (courseError || !course) {
      return ok<CurriculumData>({
        modules: [],
        totalLessons: 0,
        completedLessons: 0,
        progressPercent: 0,
        currentLessonId: null,
      });
    }

    // Fetch all user progress for this course's lessons
    const allLessonIds: string[] = [];
    const units = (course.units as unknown[]) || [];
    for (const u of units) {
      const unit = u as { lessons?: { id: string }[] };
      if (unit.lessons) {
        for (const l of unit.lessons) {
          allLessonIds.push(l.id);
        }
      }
    }

    let progressMap: Record<string, { completed: boolean; completedAt: string | null }> = {};
    if (allLessonIds.length > 0) {
      const { data: progressData } = await admin
        .from('user_progress')
        .select('lesson_id, completed, completed_at')
        .eq('user_id', user.id)
        .in('lesson_id', allLessonIds);

      if (progressData) {
        for (const p of progressData) {
          progressMap[p.lesson_id] = {
            completed: !!p.completed,
            completedAt: p.completed_at ?? null,
          };
        }
      }
    }

    // Build flat ordered lesson list for locking logic
    const flatLessons: { id: string; unitIndex: number; lessonIndex: number }[] = [];
    const sortedUnits = units
      .map((u) => {
        const unit = u as {
          id: string;
          title: string;
          order_index: number;
          lessons?: unknown[];
        };
        return {
          ...unit,
          lessons: (unit.lessons || [])
            .map((l) => {
              const lesson = l as {
                id: string;
                title: string;
                type?: string;
                duration?: string;
                order_index: number;
              };
              return {
                id: lesson.id,
                title: lesson.title,
                type: lesson.type || 'video',
                duration: lesson.duration ?? null,
                orderIndex: lesson.order_index,
              };
            })
            .sort((a: { orderIndex: number }, b: { orderIndex: number }) => a.orderIndex - b.orderIndex),
        };
      })
      .sort((a: { order_index: number }, b: { order_index: number }) => a.order_index - b.order_index);

    sortedUnits.forEach((unit, uIdx) => {
      unit.lessons.forEach((lesson: { id: string; title: string; type: string; duration: string | null; orderIndex: number }, lIdx: number) => {
        flatLessons.push({ id: lesson.id, unitIndex: uIdx, lessonIndex: lIdx });
      });
    });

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

    const modules: CurriculumModule[] = sortedUnits.map((unit) => {
      const lessons: CurriculumLesson[] = unit.lessons.map((lesson: { id: string; title: string; type: string; duration: string | null; orderIndex: number }) => {
        const prog = progressMap[lesson.id];
        const state = lessonStates[lesson.id] || { locked: true, isCurrent: false };

        totalLessons++;
        if (prog?.completed) completedLessons++;

        return {
          ...lesson,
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
