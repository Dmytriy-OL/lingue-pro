import { type ReactNode, useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCurrentUser } from "@/features/auth/api/me";
import { useAuthStore } from "@/features/auth/store/authStore";

interface RequireAuthProps {
  children: ReactNode;
}

export function RequireAuth({ children }: RequireAuthProps) {
  const { isAuthenticated, isHydrated, user } = useAuth();
  const location = useLocation();
  const setUser = useAuthStore((s) => s.setUser);
  
  // Fetch current user if we are authenticated but don't have the user object yet
  const { data: fetchedUser, isLoading: isUserLoading } = useCurrentUser();

  useEffect(() => {
    if (fetchedUser && (!user || user.id !== fetchedUser.id)) {
      setUser(fetchedUser);
    }
  }, [fetchedUser, user, setUser]);

  if (!isHydrated || (isAuthenticated && !user && isUserLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export function RedirectIfAuthenticated({ children }: RequireAuthProps) {
  const { isAuthenticated, isHydrated } = useAuth();

  if (!isHydrated) return null;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
