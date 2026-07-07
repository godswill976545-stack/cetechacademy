import axios from '@/services/axios';
import type { ApiSuccess } from '../utils/utils.types';
import type { Course } from './course.types';

/** Fetch the enrolled course tree (units + lessons) for the current user. */
export const getCourse = async (): Promise<Course | null> => {
  const { data } = await axios.get<ApiSuccess<Course | null>>('/courses');
  return data.data;
};
