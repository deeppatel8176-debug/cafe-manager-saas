import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Profile, UserRole } from '@/types';
import { INITIAL_PROFILES } from '../mock-data';

interface AuthState {
  currentProfile: Profile | null;
  allStaff: Profile[];
  isAuthenticated: boolean;
  login: (email: string, pinOrPass: string) => Promise<{ success: boolean; error?: string }>;
  switchUser: (role: UserRole) => void;
  logout: () => void;
  updateProfile: (updated: Partial<Profile>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      currentProfile: INITIAL_PROFILES[0], // Default logged in as Super Admin
      allStaff: INITIAL_PROFILES,
      isAuthenticated: true,

      login: async (email: string, pinOrPass: string) => {
        const staff = get().allStaff.find(
          (p) => p.email.toLowerCase() === email.toLowerCase() || p.pin_code === pinOrPass
        );
        if (staff && staff.is_active) {
          set({ currentProfile: staff, isAuthenticated: true });
          return { success: true };
        }
        return { success: false, error: 'Invalid staff email or 4-digit PIN' };
      },

      switchUser: (role: UserRole) => {
        const staff = get().allStaff.find((p) => p.role === role);
        if (staff) {
          set({ currentProfile: staff, isAuthenticated: true });
        }
      },

      logout: () => {
        set({ currentProfile: null, isAuthenticated: false });
      },

      updateProfile: (updated) => {
        const current = get().currentProfile;
        if (!current) return;
        const newProf = { ...current, ...updated };
        set({
          currentProfile: newProf,
          allStaff: get().allStaff.map((p) => (p.id === current.id ? newProf : p)),
        });
      },
    }),
    {
      name: 'artisan-cafe-auth-session',
    }
  )
);

