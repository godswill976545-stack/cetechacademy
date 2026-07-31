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
    const rateLimit = checkRateLimit(rateLimitKey, 30, 60_000);
    if (!rateLimit.allowed) {
      console.warn(`Rate limit exceeded for user ${user.id}`);
      return fail('Too many requests. Please slow down.', 429);
    }

    // F9.5 — Detect scraping patterns
    if (isScrapingPattern(user.id)) {
      console.warn(`Scraping pattern detected for user ${user.id}`);
    }

    // Fetch lesson content
    const lessonResult = await admin.query(
      `SELECT id, title, description, type, content_markdown, duration,
              video_url, mux_playback_id, youtube_id, unit_id
       FROM lessons
       WHERE id = $1`,
      [lessonId]
    );

    if (lessonResult.rows.length === 0) {
      return fail('Lesson not found', 404);
    }

    const lesson = lessonResult.rows[0];

    // Check sequential locking (F6.2)
    // Find the lesson's position in the course
    const unitResult = await admin.query(
      `SELECT id, course_id, order_index FROM units WHERE id = $1`,
      [lesson.unit_id]
    );

    if (unitResult.rows.length > 0) {
      const unit = unitResult.rows[0];

      // Get all lessons in order for this course
      const allLessonsResult = await admin.query(
        `SELECT l.id, l.order_index
         FROM lessons l
         JOIN units u ON u.id = l.unit_id
         WHERE u.course_id = $1
         ORDER BY u.order_index ASC, l.order_index ASC`,
        [unit.course_id]
      );

      if (allLessonsResult.rows.length > 0) {
        const allLessons = allLessonsResult.rows;
        // Find this lesson's position
        const lessonIdx = allLessons.findIndex((l: { id: string }) => l.id === lessonId);
        if (lessonIdx > 0) {
          // Check all previous lessons are completed
          const prevLessonIds = allLessons.slice(0, lessonIdx).map((l: { id: string }) => l.id);
          const progressResult = await admin.query(
            `SELECT lesson_id, completed
             FROM user_progress
             WHERE user_id = $1 AND lesson_id = ANY($2)`,
            [user.id, prevLessonIds]
          );

          const completedIds = new Set(
            (progressResult.rows || []).filter((p: { completed: boolean }) => p.completed).map((p: { lesson_id: string }) => p.lesson_id)
          );

          const allPrevComplete = prevLessonIds.every((id: string) => completedIds.has(id));
          if (!allPrevComplete) {
            return fail('This lesson is locked. Complete previous lessons first.', 403);
          }
        }
      }
    }

    // Check if quiz exists for this lesson
    const quizResult = await admin.query(
      `SELECT id FROM quizzes WHERE lesson_id = $1 LIMIT 1`,
      [lessonId]
    );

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
      hasQuiz: quizResult.rows.length > 0,
    };

    return ok(content);
  } catch (err) {
    console.error('Lesson content error:', err);
    return fail('Internal server error', 500);
  }
}