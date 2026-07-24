import { useQuery } from '@tanstack/react-query';
import { getStudentInvoices } from '@/services/api/student';
import { queryKeys } from './queryKeys';

export function useStudentInvoices(enabled = true) {
  return useQuery({
    queryKey: queryKeys.studentInvoices,
    queryFn: getStudentInvoices,
    enabled,
  });
}
