import { useQuery } from '@tanstack/react-query';
import { getMe } from '@/services/api/user';
import { queryKeys } from './queryKeys';

export function useMe(enabled = true) {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: getMe,
    enabled,
  });
}
