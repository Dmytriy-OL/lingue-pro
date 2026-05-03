import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { AuthUser } from "@/features/auth/types";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  isHydrated: boolean;
}

interface AuthActions {
  setTokens: (tokens: { access_token: string; refresh_token: string }) => void;
  setUser: (user: AuthUser | null) => void;
  setSession: (params: {
    tokens: { access_token: string; refresh_token: string };
    user?: AuthUser | null;
  }) => void;
  logout: () => void;
  _setHydrated: () => void;
}

export type AuthStore = AuthState & AuthActions;

const initialState: AuthState = {
  accessToken: null,
  refreshToken: null,
  user: null,
  isHydrated: false,
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      ...initialState,
      setTokens: ({ access_token, refresh_token }) =>
        set({ accessToken: access_token, refreshToken: refresh_token }),
      setUser: (user) => set({ user }),
      setSession: ({ tokens, user }) =>
        set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          user: user ?? null,
        }),
      logout: () => set({ ...initialState, isHydrated: true }),
      _setHydrated: () => set({ isHydrated: true }),
    }),
    {
      name: "lingue-pro:auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
      }),
      onRehydrateStorage: () => (state) => {
        state?._setHydrated();
      },
    },
  ),
);

export const authSelectors = {
  isAuthenticated: (s: AuthStore) => Boolean(s.accessToken),
  user: (s: AuthStore) => s.user,
  accessToken: (s: AuthStore) => s.accessToken,
};
