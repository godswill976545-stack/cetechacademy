import axios from '@/services/axios';
import type { ApiSuccess } from '../utils/utils.types';
import type { ContactPayload } from './contact.types';

/** Submit a program inquiry / contact request. */
export const submitContact = async (
  payload: ContactPayload
): Promise<{ message: string }> => {
  const { data } = await axios.post<ApiSuccess<{ message: string }>>('/contact', payload);
  return data.data;
};
