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
  const logout = useAuthStore((s) => s.logout);
  
  const { data: fetchedUser, isLoading: isUserLoading, isError: isUserError } = useCurrentUser();

  useEffect(() => {
    if (fetchedUser && (!user || JSON.stringify(user) !== JSON.stringify(fetchedUser))) {
      setUser(fetchedUser);
    }
  }, [fetchedUser, user, setUser]);

  useEffect(() => {
    if (isUserError) {
      logout();
    }
  }, [isUserError, logout]);

  if (!isHydrated || (isAuthenticated && isUserLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (isUserError) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!user && !fetchedUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export function RedirectIfAuthenticated({ children }: RequireAuthProps) {
  const { isAuthenticated, isHydrated } = useAuth();
  const { data: fetchedUser, isLoading: isUserLoading, isError: isUserError } = useCurrentUser();
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    if (isUserError) {
      logout();
    }
  }, [isUserError, logout]);

  if (!isHydrated) return null;
  if (isAuthenticated && isUserLoading) return null;
  if (isAuthenticated && fetchedUser) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
