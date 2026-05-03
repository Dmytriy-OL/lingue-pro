import { Outlet } from "react-router-dom";

import { env } from "@/shared/config/env";

export function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="flex w-full max-w-md flex-col items-center gap-6 rounded-lg border border-border bg-card p-8 shadow-sm">
        <div className="text-center">
          <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
            {env.VITE_APP_NAME}
          </p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
