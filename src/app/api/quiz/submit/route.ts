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
    const quizResult = await admin.query(
      `SELECT id FROM quizzes WHERE lesson_id = $1 LIMIT 1`,
      [lessonId]
    );
    const quiz = quizResult.rows[0];
    if (!quiz) return fail('Quiz not found for this lesson', 404);

    // Fetch questions + correct answers via JOIN
    const questionsResult = await admin.query(
      `SELECT q.id, q.order_index, qa.correct_answer
       FROM questions q
       JOIN question_answers qa ON qa.question_id = q.id
       WHERE q.quiz_id = $1
       ORDER BY q.order_index ASC`,
      [quiz.id]
    );

    const questions = questionsResult.rows;
    if (!questions || questions.length === 0) {
      return fail('Quiz has no questions', 400);
    }

    let correctCount = 0;
    const totalCount = questions.length;
    questions.forEach((q, idx) => {
      const userAnswer = answerMap[idx];
      const correctAnswer = q.correct_answer;
      if (userAnswer !== undefined && correctAnswer !== undefined && String(userAnswer) === correctAnswer) {
        correctCount++;
      }
    });

    const score = Math.round((correctCount / totalCount) * 100);
    const passed = score >= 70;

    // Upsert user progress (INSERT ... ON CONFLICT)
    const completedAt = passed ? new Date().toISOString() : null;

    await admin.query(
      `INSERT INTO user_progress (user_id, lesson_id, completed, completed_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET
         completed = EXCLUDED.completed,
         completed_at = EXCLUDED.completed_at`,
      [user.id, lessonId, passed, completedAt]
    );

    return ok({ score, correctCount, totalCount, passed });
  } catch (err) {
    console.error('Quiz submission error:', err);
    return fail('Internal server error', 500);
  }
}