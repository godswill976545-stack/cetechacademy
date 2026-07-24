import { useQuery } from '@tanstack/react-query';
import { getLessonContent } from '@/services/api/quiz';
import { queryKeys } from './queryKeys';

export function useLessonContent(lessonId: string | null, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.lessonContent, lessonId],
    queryFn: () => getLessonContent(lessonId!),
    enabled: enabled && !!lessonId,
  });
}
