import { useQuery } from '@tanstack/react-query';
import { getQuizQuestions } from '@/services/api/quiz';
import { queryKeys } from './queryKeys';

export function useQuizQuestions(lessonId: string | null, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.quizQuestions, lessonId],
    queryFn: () => getQuizQuestions(lessonId!),
    enabled: enabled && !!lessonId,
  });
}
