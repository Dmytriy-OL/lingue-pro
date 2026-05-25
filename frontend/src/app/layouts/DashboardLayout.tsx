import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  BookOpen, 
  BookText, 
  Dumbbell, 
  UserCheck, 
  GraduationCap, 
  Award, 
  Users, 
  MessageSquare, 
  Languages, 
  Globe2, 
  Layers, 
  CheckSquare,
  Zap,
  LogOut,
  User as UserIcon
} from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { env } from "@/shared/config/env";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLogout } from "@/features/auth/api/logout";
import { getFullName, getInitials } from "@/shared/lib/format";

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/courses", label: "Courses", icon: BookOpen },
  { to: "/lessons", label: "Lessons", icon: BookText },
  { to: "/exercises", label: "Exercises", icon: Dumbbell },
  { to: "/enrollments", label: "Enrollments", icon: UserCheck },
  { to: "/teachers", label: "Teachers", icon: GraduationCap },
  { to: "/certificates", label: "Certificates", icon: Award },
  { to: "/users", label: "Users", icon: Users },
  { to: "/posts", label: "Posts", icon: MessageSquare },
  { to: "/languages", label: "Languages", icon: Languages },
  { to: "/countries", label: "Countries", icon: Globe2 },
  { to: "/tiers", label: "Tiers", icon: Layers },
  { to: "/tasks", label: "Tasks", icon: CheckSquare },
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
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[260px_1fr] bg-slate-50/50">
      <aside className="hidden border-r border-border/50 bg-white/80 backdrop-blur-xl md:flex md:flex-col shadow-sm">
        <div className="flex h-16 items-center border-b border-border/50 px-6 font-extrabold text-xl tracking-tight text-primary gap-2.5">
          <div className="bg-primary/10 p-1.5 rounded-lg">
            <Zap className="w-5 h-5 text-primary fill-primary" />
          </div>
          {env.VITE_APP_NAME}
        </div>
        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="flex flex-col gap-0.5">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === "/dashboard"}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 mb-1",
                      isActive 
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                        : "text-muted-foreground hover:bg-primary/10 hover:text-primary",
                    )
                  }
                >
                  <item.icon className={cn("w-5 h-5 transition-transform duration-200 group-hover:scale-110")} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border/50 bg-white/80 backdrop-blur-md px-6 sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <span className="md:hidden text-lg font-bold flex items-center gap-2 text-primary">
              <Zap className="w-5 h-5 text-primary fill-primary" />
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
                <div className="absolute right-0 top-full mt-2 hidden w-56 rounded-xl border border-border/50 bg-white p-1.5 shadow-xl group-hover:block z-50">
                  <NavLink 
                    to="/profile" 
                    className="flex items-center gap-2 w-full rounded-md px-3 py-2 text-left text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                  >
                    <UserIcon className="w-4 h-4" />
                    My Profile
                  </NavLink>
                  <div className="my-1.5 h-px bg-border/50" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isPending}
                    className="flex items-center gap-2 w-full rounded-md px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    {isPending ? "Signing out..." : "Sign out"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                disabled={isPending}
                className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-60 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                {isPending ? "..." : "Sign out"}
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
