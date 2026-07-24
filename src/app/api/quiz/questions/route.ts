import { requirePaidUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface QuizQuestion {
  id: string;
  text: string;
  type: string;
  options: string[];
  orderIndex: number;
}

export interface QuizInfo {
  quizId: string;
  title: string;
  passingScore: number;
  timeLimitMinutes: number | null;
  questions: QuizQuestion[];
}

/**
 * F6.3 — Per-lesson quiz: fetch questions WITHOUT correct answers.
 * F6.5 — Question types: MCQ (single/multi), true/false.
 * Correct answers are NEVER sent to the client (PRD §7 correctness rule).
 */
export async function GET(req: Request) {
  try {
    const ctx = await requirePaidUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin } = ctx;

    const { searchParams } = new URL(req.url);
    const lessonId = searchParams.get('lessonId');

    if (!lessonId || !UUID_RE.test(lessonId)) {
      return fail('Invalid lessonId', 400);
    }

    // Find quiz for this lesson
    const { data: quiz, error: quizError } = await admin
      .from('quizzes')
      .select('id, title, passing_score, time_limit_minutes')
      .eq('lesson_id', lessonId)
      .single();

    if (quizError || !quiz) {
      return fail('No quiz found for this lesson', 404);
    }

    // Fetch questions WITHOUT correct answers (question_answers is service-role only)
    const { data: questions, error: qError } = await admin
      .from('questions')
      .select('id, question_text, question_type, options, order_index')
      .eq('quiz_id', quiz.id)
      .order('order_index', { ascending: true });

    if (qError || !questions || questions.length === 0) {
      return fail('Quiz has no questions', 400);
    }

    // Shuffle question order for anti-cheat (F6.9)
    const shuffled = [...questions].sort(() => Math.random() - 0.5);

    const result: QuizInfo = {
      quizId: quiz.id,
      title: quiz.title,
      passingScore: quiz.passing_score ?? 70,
      timeLimitMinutes: quiz.time_limit_minutes ?? null,
      questions: shuffled.map((q) => ({
        id: q.id,
        text: q.question_text,
        type: q.question_type || 'mcq',
        options: (q.options as string[]) || [],
        orderIndex: q.order_index,
      })),
    };

    return ok(result);
  } catch (err) {
    console.error('Quiz questions error:', err);
    return fail('Internal server error', 500);
  }
}
