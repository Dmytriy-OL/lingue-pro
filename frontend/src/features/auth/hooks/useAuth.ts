import { useAuthStore } from "@/features/auth/store/authStore";

export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const logout = useAuthStore((s) => s.logout);

  return {
    user,
    accessToken,
    isAuthenticated: Boolean(accessToken),
    isHydrated,
    logout,
  };
}
