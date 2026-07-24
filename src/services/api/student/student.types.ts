export interface StudentProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: string;
  studentCode: string | null;
  declaredTrack: string | null;
  declaredLevel: string | null;
  assignedTracks: string[];
  paymentStatus: string;
  isVerified: boolean;
  applicationStatus: string | null;
  cohortName: string | null;
  trackName: string | null;
}

export interface UpdateProfilePayload {
  full_name?: string;
  avatar_url?: string;
}

export interface InvoiceItem {
  id: string;
  amount: number;
  currency: string;
  dueDate: string | null;
  status: string;
  paidAt: string | null;
  cohortName: string | null;
}

export interface CurriculumLesson {
  id: string;
  title: string;
  type: string;
  duration: string | null;
  orderIndex: number;
  completed: boolean;
  completedAt: string | null;
  locked: boolean;
  isCurrent: boolean;
}

export interface CurriculumModule {
  id: string;
  title: string;
  orderIndex: number;
  lessons: CurriculumLesson[];
}

export interface CurriculumData {
  modules: CurriculumModule[];
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  currentLessonId: string | null;
}
