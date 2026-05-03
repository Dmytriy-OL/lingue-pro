import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { cn } from "@/shared/lib/cn";
import { env } from "@/shared/config/env";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/api/logout";
import { getFullName, getInitials } from "@/shared/lib/format";

interface NavItem {
  to: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/courses", label: "Courses" },
  { to: "/lessons", label: "Lessons" },
  { to: "/exercises", label: "Exercises" },
  { to: "/enrollments", label: "Enrollments" },
  { to: "/teachers", label: "Teachers" },
  { to: "/certificates", label: "Certificates" },
  { to: "/users", label: "Users" },
  { to: "/posts", label: "Posts" },
  { to: "/languages", label: "Languages" },
  { to: "/countries", label: "Countries" },
  { to: "/tiers", label: "Tiers" },
  { to: "/tasks", label: "Tasks" },
];

export function DashboardLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { mutate: logout, isPending } = useLogout();

  const handleLogout = () => {
    logout(undefined, {
      onSettled: () => navigate("/login", { replace: true }),
    });
  };

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[240px_1fr]">
      <aside className="hidden border-r border-border bg-card md:flex md:flex-col">
        <div className="flex h-14 items-center border-b border-border px-4 text-sm font-semibold">
          {env.VITE_APP_NAME}
        </div>
        <nav className="flex-1 overflow-y-auto p-2">
          <ul className="flex flex-col gap-0.5">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === "/dashboard"}
                  className={({ isActive }) =>
                    cn(
                      "block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      isActive && "bg-accent font-medium text-accent-foreground",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-background px-4">
          <div className="flex items-center gap-3">
            <span className="md:hidden text-sm font-semibold">
              {env.VITE_APP_NAME}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <div className="group relative flex items-center gap-2 cursor-pointer">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {getInitials(user.name, user.surname)}
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-xs font-medium leading-tight">
                    {getFullName(user.name, user.surname)}
                  </p>
                  <p className="text-[11px] leading-tight text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                
                {/* Dropdown Menu */}
                <div className="absolute right-0 top-full mt-1 hidden w-48 rounded-md border border-border bg-card p-1 shadow-md group-hover:block z-50">
                  <NavLink 
                    to="/profile" 
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                  >
                    My Profile
                  </NavLink>
                  <div className="my-1 h-px bg-border" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isPending}
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
                  >
                    {isPending ? "Signing out..." : "Sign out"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                disabled={isPending}
                className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-accent disabled:opacity-60"
              >
                {isPending ? "…" : "Sign out"}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
