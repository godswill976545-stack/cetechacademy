import axios from '@/services/axios';
import type { ApiSuccess } from '../utils/utils.types';
import type { StudentProfile, UpdateProfilePayload, InvoiceItem, CurriculumData } from './student.types';

/** Fetch the current student's full profile. */
export const getStudentProfile = async (): Promise<StudentProfile> => {
  const { data } = await axios.get<ApiSuccess<StudentProfile>>('/student/profile');
  return data.data;
};

/** Update allowed profile fields (full_name, avatar_url). */
export const updateStudentProfile = async (
  payload: UpdateProfilePayload
): Promise<{ message: string }> => {
  const { data } = await axios.post<ApiSuccess<{ message: string }>>(
    '/student/profile/update',
    payload
  );
  return data.data;
};

/** Fetch the student's invoices. */
export const getStudentInvoices = async (): Promise<InvoiceItem[]> => {
  const { data } = await axios.get<ApiSuccess<InvoiceItem[]>>('/student/invoices');
  return data.data;
};

/** Fetch the student's curriculum with progress and locking state. */
export const getStudentCurriculum = async (): Promise<CurriculumData> => {
  const { data } = await axios.get<ApiSuccess<CurriculumData>>('/student/curriculum');
  return data.data;
};
