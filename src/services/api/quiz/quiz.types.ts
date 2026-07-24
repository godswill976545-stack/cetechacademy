export interface QuizSubmitPayload {
  lessonId: string;
  answers: Record<number, number>;
}

export interface QuizResult {
  score: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
}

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
