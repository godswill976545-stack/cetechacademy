import { useMutation } from '@tanstack/react-query';
import { submitContact } from '@/services/api/contact';

export function useContact() {
  return useMutation({ mutationFn: submitContact });
}
