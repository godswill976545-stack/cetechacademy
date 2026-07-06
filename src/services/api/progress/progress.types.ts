export interface ProgressItem {
  lessonId: string;
  completed: boolean;
  completedAt: string | null;
}

export interface UpdateProgressPayload {
  lessonId: string;
  completed: boolean;
}
