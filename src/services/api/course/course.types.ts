export type LessonType = 'video' | 'quiz' | 'assignment';

export interface Lesson {
  id: string;
  title: string;
  type: LessonType;
  duration: string | null;
  youtubeId: string | null;
  description: string | null;
  orderIndex: number;
}

export interface Unit {
  id: string;
  title: string;
  orderIndex: number;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  title: string;
  description: string | null;
  units: Unit[];
}
