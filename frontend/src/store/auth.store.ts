import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '../api/auth.api';
import type { LoginPayload, RegisterPayload, User } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  register: (payload: RegisterPayload) => Promise<void>;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      error: null,

      register: async (payload) => {
        set({ isLoading: true, error: null });
        try {
          const data = await authApi.register(payload);
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isLoading: false,
          });
        } catch (err: any) {
          const msg =
            err?.response?.data?.message ?? 'Registration failed. Try again.';
          set({ isLoading: false, error: Array.isArray(msg) ? msg[0] : msg });
          throw err;
        }
      },

      login: async (payload) => {
        set({ isLoading: true, error: null });
        try {
          const data = await authApi.login(payload);
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isLoading: false,
          });
        } catch (err: any) {
          const msg =
            err?.response?.data?.message ?? 'Invalid email or password.';
          set({ isLoading: false, error: Array.isArray(msg) ? msg[0] : msg });
          throw err;
        }
      },

      logout: () => {
        const { refreshToken } = get();
        if (refreshToken) {
          authApi.logout(refreshToken).catch(() => {}); // fire-and-forget
        }
        set({ user: null, accessToken: null, refreshToken: null, error: null });
      },

      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken }),

      clearError: () => set({ error: null }),
    }),
    {
      name: 'safestreet-auth', // localStorage key
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    },
  ),
);
