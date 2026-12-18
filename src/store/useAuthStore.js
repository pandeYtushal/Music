import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      user: { displayName: 'Listener' },
      setDisplayName: (value) => set({
        user: { displayName: String(value || '').trim().slice(0, 40) || 'Listener' },
      }),
    }),
    {
      name: 'melody-local-profile',
      partialize: ({user}) => ({user: {displayName: user.displayName}}),
    },
  ),
);
