import { create } from 'zustand';

export type StudentPortalTab = 'curriculum' | 'profile' | 'billing' | 'lesson';

interface StudentPortalState {
  activeTab: StudentPortalTab;
  selectedLessonId: string | null;
  sidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  setActiveTab: (tab: StudentPortalTab) => void;
  selectLesson: (lessonId: string | null) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
}

export const useStudentStore = create<StudentPortalState>((set) => ({
  activeTab: 'curriculum',
  selectedLessonId: null,
  sidebarOpen: true,
  mobileSidebarOpen: false,
  setActiveTab: (tab) => set({ activeTab: tab }),
  selectLesson: (lessonId) => set({ selectedLessonId: lessonId, activeTab: 'lesson' }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
}));
