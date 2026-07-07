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
