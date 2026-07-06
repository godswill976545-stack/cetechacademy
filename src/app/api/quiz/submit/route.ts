import { requirePaidUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

    const { lessonId, answers } = (body || {}) as { lessonId?: unknown; answers?: unknown };
    if (typeof lessonId !== 'string' || !UUID_RE.test(lessonId)) {
      return fail('Invalid lessonId', 400);
    }
    if (typeof answers !== 'object' || answers === null || Array.isArray(answers)) {
      return fail('Invalid answers', 400);
    }
    const answerMap = answers as Record<string, unknown>;

    // Find the quiz for this lesson.
    const { data: quiz } = await admin
      .from('quizzes')
      .select('id')
      .eq('lesson_id', lessonId)
      .single();
    if (!quiz) return fail('Quiz not found for this lesson', 404);

    // Fetch questions + correct answers.
    const { data: questions, error: qError } = await admin
      .from('questions')
      .select('id, order_index, question_answers ( correct_answer )')
      .eq('quiz_id', quiz.id)
      .order('order_index', { ascending: true });

    if (qError || !questions || questions.length === 0) {
      return fail('Quiz has no questions', 400);
    }

    let correctCount = 0;
    const totalCount = questions.length;
    questions.forEach((q, idx) => {
      const userAnswer = answerMap[idx];
      const correctAnswer = (q.question_answers as { correct_answer?: string }[] | undefined)?.[0]
        ?.correct_answer;
      if (userAnswer !== undefined && correctAnswer !== undefined && String(userAnswer) === correctAnswer) {
        correctCount++;
      }
    });

    const score = Math.round((correctCount / totalCount) * 100);
    const passed = score >= 70;

    await admin.from('user_progress').upsert(
      {
        user_id: user.id,
        lesson_id: lessonId,
        completed: passed,
        completed_at: passed ? new Date().toISOString() : null,
      },
      { onConflict: 'user_id, lesson_id' }
    );

    return ok({ score, correctCount, totalCount, passed });
  } catch (err) {
    console.error('Quiz submission error:', err);
    return fail('Internal server error', 500);
  }
}
