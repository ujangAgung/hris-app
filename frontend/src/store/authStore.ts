import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role:
    | "superadmin"
    | "admin_hrd"
    | "admin_cabang"
    | "karyawan"
    | "admin_purchasing"
    | "staff_purchasing";
  branch_id: number | null;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setSession: (data: {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
  }) => void;
  setAccessToken: (accessToken: string, refreshToken?: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setSession: ({ user, accessToken, refreshToken }) =>
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
        }),

      setAccessToken: (accessToken, refreshToken) =>
        set((state) => ({
          accessToken,
          refreshToken: refreshToken ?? state.refreshToken,
        })),

      logout: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: "hris-auth", // key di localStorage
    }
  )
);

/**
 * Helper untuk dipakai di luar React component (misal di axios interceptor),
 * karena hook useAuthStore() cuma boleh dipanggil di dalam component/hook lain.
 */
export const authStore = useAuthStore;

/** Cek apakah user punya salah satu role yang diizinkan. */
export function hasRole(user: AuthUser | null, ...roles: AuthUser["role"][]) {
  if (!user) return false;
  return roles.includes(user.role);
}
