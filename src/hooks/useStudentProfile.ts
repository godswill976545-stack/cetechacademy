import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getStudentProfile, updateStudentProfile } from '@/services/api/student';
import { queryKeys } from './queryKeys';

export function useStudentProfile(enabled = true) {
  return useQuery({
    queryKey: queryKeys.studentProfile,
    queryFn: getStudentProfile,
    enabled,
  });
}

export function useUpdateStudentProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateStudentProfile,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.studentProfile });
    },
  });
}
