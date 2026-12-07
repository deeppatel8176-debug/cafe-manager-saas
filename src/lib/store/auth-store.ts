import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Profile, UserRole } from '@/types';

interface AuthState {
  currentProfile: Profile | null;
  tenant: { id: string; name: string; plan: string; is_active: boolean } | null;
  allStaff: Profile[];
  isAuthenticated: boolean;
  login: (email: string, pinOrPass: string) => Promise<{ success: boolean; error?: string }>;
  switchUser: (role: UserRole) => void;
  logout: () => void;
  updateProfile: (updated: Partial<Profile>) => void;
  fetchCurrentSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      currentProfile: null,
      tenant: null,
      allStaff: [],
      isAuthenticated: false,

      fetchCurrentSession: async () => {
        try {
          const httpRes = await fetch('/api/auth/me');
          const res = await httpRes.json();

          if (
            httpRes.status === 403 ||
            res.deleted ||
            res.suspended ||
            !res.profile ||
            !res.tenant ||
            res.tenant?.is_active === false ||
            res.profile?.is_active === false
          ) {
            const { useCafeStore } = await import('@/lib/store/cafe-store');
            useCafeStore.getState().resetStore();
            set({ currentProfile: null, tenant: null, isAuthenticated: false, allStaff: [] });
            try {
              localStorage.removeItem('saas-cafe-management-store-v2');
              localStorage.removeItem('saas-cafe-auth-session-v2');
              localStorage.removeItem('petpooja-cart-store-v2');
              localStorage.removeItem('tenant_plan');
            } catch {}
            if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
              window.location.replace(res.suspended ? '/login?suspended=1' : '/login?deleted=1');
            }
            return;
          }

          if (res.profile) {
            const previousTenantId = get().tenant?.id;
            const newTenantId = res.tenant?.id;

            // If tenant changed, immediately purge stale cafe data!
            if (previousTenantId && newTenantId && previousTenantId !== newTenantId) {
              const { useCafeStore } = await import('@/lib/store/cafe-store');
              useCafeStore.getState().resetStore();
            }

            set({
              currentProfile: res.profile,
              tenant: res.tenant || null,
              isAuthenticated: true,
              allStaff: Array.isArray(res.staff) && res.staff.length > 0 ? res.staff : [res.profile],
            });
          }
        } catch (err) {
          console.error('Failed to fetch auth session:', err);
        }
      },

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
        } else if (get().currentProfile) {
          set({
            currentProfile: {
              ...get().currentProfile!,
              role,
            },
          });
        }
      },

      logout: () => {
        set({ currentProfile: null, tenant: null, isAuthenticated: false, allStaff: [] });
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
      name: 'saas-cafe-auth-session-v2',
    }
  )
);
