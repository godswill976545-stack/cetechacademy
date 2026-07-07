import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile } from '@/services/api/user/user.types';

interface UserState {
  profile: UserProfile | null;
  setProfile: (profile: UserProfile | null) => void;
  clearProfile: () => void;
}

/** Lightweight cached snapshot of the signed-in user's profile. */
export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      profile: null,
      setProfile: (profile) => set({ profile }),
      clearProfile: () => set({ profile: null }),
    }),
    { name: 'cetech-user' }
  )
);
