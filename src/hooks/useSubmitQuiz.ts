import { useMutation, useQueryClient } from '@tanstack/react-query';
import { submitQuiz } from '@/services/api/quiz';
import { queryKeys } from './queryKeys';

export function useSubmitQuiz() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: submitQuiz,
    onSuccess: (result) => {
      if (result.passed) {
        qc.invalidateQueries({ queryKey: queryKeys.progress });
      }
    },
  });
}
