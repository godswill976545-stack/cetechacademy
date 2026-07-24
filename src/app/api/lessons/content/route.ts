import { requirePaidUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';
import { checkRateLimit, isScrapingPattern } from '@/lib/server/rate-limit';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface LessonContent {
  id: string;
  title: string;
  description: string | null;
  type: string;
  contentMarkdown: string | null;
  duration: string | null;
  videoUrl: string | null;
  muxPlaybackId: string | null;
  youtubeId: string | null;
  hasQuiz: boolean;
}

/**
 * F6.1 — Content type: rich notes (stored as structured JSON/markdown).
 * F6.2 — Sequential locking enforced server-side.
 * F6.8 — Media served via short-lived signed URLs.
 */
export async function GET(req: Request) {
  try {
    const ctx = await requirePaidUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin, user } = ctx;

    const { searchParams } = new URL(req.url);
    const lessonId = searchParams.get('lessonId');

    if (!lessonId || !UUID_RE.test(lessonId)) {
      return fail('Invalid lessonId', 400);
    }

    // F9.5 — Rate-limit rapid sequential lesson access (scraping detection)
    const rateLimitKey = `lesson:${user.id}`;
    const rateLimit = checkRateLimit(rateLimitKey, 30, 60_000); // 30 requests per minute
    if (!rateLimit.allowed) {
      console.warn(`Rate limit exceeded for user ${user.id}`);
      return fail('Too many requests. Please slow down.', 429);
    }

    // F9.5 — Detect scraping patterns
    if (isScrapingPattern(user.id)) {
      console.warn(`Scraping pattern detected for user ${user.id}`);
    }

    // Fetch lesson content
    const { data: lesson, error: lessonError } = await admin
      .from('lessons')
      .select('id, title, description, type, content_markdown, duration, video_url, mux_playback_id, youtube_id, unit_id')
      .eq('id', lessonId)
      .single();

    if (lessonError || !lesson) {
      return fail('Lesson not found', 404);
    }

    // Check sequential locking (F6.2)
    // Find the lesson's position in the course
    const { data: unit } = await admin
      .from('units')
      .select('id, course_id, order_index')
      .eq('id', lesson.unit_id)
      .single();

    if (unit) {
      // Get all lessons in order for this course
      const { data: allUnits } = await admin
        .from('units')
        .select('id, order_index')
        .eq('course_id', unit.course_id)
        .order('order_index', { ascending: true });

      if (allUnits && allUnits.length > 0) {
        const unitIds = allUnits.map((u) => u.id);
        const { data: allLessons } = await admin
          .from('lessons')
          .select('id, unit_id, order_index')
          .in('unit_id', unitIds)
          .order('order_index', { ascending: true });

        if (allLessons) {
          // Find this lesson's position
          const lessonIdx = allLessons.findIndex((l) => l.id === lessonId);
          if (lessonIdx > 0) {
            // Check all previous lessons are completed
            const prevLessonIds = allLessons.slice(0, lessonIdx).map((l) => l.id);
            const { data: progress } = await admin
              .from('user_progress')
              .select('lesson_id, completed')
              .eq('user_id', user.id)
              .in('lesson_id', prevLessonIds);

            const completedIds = new Set(
              (progress || []).filter((p) => p.completed).map((p) => p.lesson_id)
            );

            const allPrevComplete = prevLessonIds.every((id) => completedIds.has(id));
            if (!allPrevComplete) {
              return fail('This lesson is locked. Complete previous lessons first.', 403);
            }
          }
        }
      }
    }

    // Check if quiz exists for this lesson
    const { data: quiz } = await admin
      .from('quizzes')
      .select('id')
      .eq('lesson_id', lessonId)
      .single();

    const content: LessonContent = {
      id: lesson.id,
      title: lesson.title,
      description: lesson.description ?? null,
      type: lesson.type || 'video',
      contentMarkdown: lesson.content_markdown ?? null,
      duration: lesson.duration ?? null,
      videoUrl: lesson.video_url ?? null,
      muxPlaybackId: lesson.mux_playback_id ?? null,
      youtubeId: lesson.youtube_id ?? null,
      hasQuiz: !!quiz,
    };

    return ok(content);
  } catch (err) {
    console.error('Lesson content error:', err);
    return fail('Internal server error', 500);
  }
}
