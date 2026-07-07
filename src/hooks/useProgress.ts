import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getProgress, updateProgress } from '@/services/api/progress';
import type { ProgressItem } from '@/services/api/progress/progress.types';
import { queryKeys } from './queryKeys';

export function useProgress(enabled = true) {
  return useQuery({
    queryKey: queryKeys.progress,
    queryFn: getProgress,
    enabled,
  });
}

export function useUpdateProgress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateProgress,
    onSuccess: (updated) => {
      qc.setQueryData<ProgressItem[]>(queryKeys.progress, (prev = []) => {
        const idx = prev.findIndex((p) => p.lessonId === updated.lessonId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = updated;
          return next;
        }
        return [...prev, updated];
      });
    },
  });
}
