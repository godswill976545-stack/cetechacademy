import axios from '@/services/axios';
import type { ApiSuccess } from '../utils/utils.types';
import type { QuizSubmitPayload, QuizResult } from './quiz.types';

/** Submit quiz answers for server-side grading. */
export const submitQuiz = async (payload: QuizSubmitPayload): Promise<QuizResult> => {
  const { data } = await axios.post<ApiSuccess<QuizResult>>('/quiz/submit', payload);
  return data.data;
};
