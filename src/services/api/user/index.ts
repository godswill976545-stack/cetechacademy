import axios from '@/services/axios';
import type { ApiSuccess } from '../utils/utils.types';
import type { UserProfile } from './user.types';

/** Resolve the currently authenticated (Clerk) user's profile. */
export const getMe = async (): Promise<UserProfile> => {
  const { data } = await axios.get<ApiSuccess<UserProfile>>('/auth/me');
  return data.data;
};
