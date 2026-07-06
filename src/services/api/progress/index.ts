import axios from '@/services/axios';
import type { ApiSuccess } from '../utils/utils.types';
import type { ProgressItem, UpdateProgressPayload } from './progress.types';

/** List the current user's lesson progress. */
export const getProgress = async (): Promise<ProgressItem[]> => {
  const { data } = await axios.get<ApiSuccess<ProgressItem[]>>('/progress');
  return data.data;
};

/** Mark a lesson complete/incomplete for the current user. */
export const updateProgress = async (
  payload: UpdateProgressPayload
): Promise<ProgressItem> => {
  const { data } = await axios.post<ApiSuccess<ProgressItem>>('/progress', payload);
  return data.data;
};
