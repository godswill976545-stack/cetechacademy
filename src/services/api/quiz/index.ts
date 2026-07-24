import axios from '@/services/axios';
import type { ApiSuccess } from '../utils/utils.types';
import type { QuizSubmitPayload, QuizResult, QuizInfo, LessonContent } from './quiz.types';

/** Submit quiz answers for server-side grading. */
export const submitQuiz = async (payload: QuizSubmitPayload): Promise<QuizResult> => {
  const { data } = await axios.post<ApiSuccess<QuizResult>>('/quiz/submit', payload);
  return data.data;
};

/** Fetch quiz questions for a lesson (without correct answers). */
export const getQuizQuestions = async (lessonId: string): Promise<QuizInfo> => {
  const { data } = await axios.get<ApiSuccess<QuizInfo>>(`/quiz/questions?lessonId=${lessonId}`);
  return data.data;
};

/** Fetch lesson content with sequential locking check. */
export const getLessonContent = async (lessonId: string): Promise<LessonContent> => {
  const { data } = await axios.get<ApiSuccess<LessonContent>>(`/lessons/content?lessonId=${lessonId}`);
  return data.data;
};
