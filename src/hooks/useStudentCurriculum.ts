import { useQuery } from '@tanstack/react-query';
import { getStudentCurriculum } from '@/services/api/student';
import { queryKeys } from './queryKeys';

export function useStudentCurriculum(enabled = true) {
  return useQuery({
    queryKey: queryKeys.studentCurriculum,
    queryFn: getStudentCurriculum,
    enabled,
  });
}
