import { useQuery } from '@tanstack/react-query';
import { getCourse } from '@/services/api/course';
import { queryKeys } from './queryKeys';

export function useCourse(enabled = true) {
  return useQuery({
    queryKey: queryKeys.course,
    queryFn: getCourse,
    enabled,
  });
}
