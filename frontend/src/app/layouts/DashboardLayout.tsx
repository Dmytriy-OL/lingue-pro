import { useState, useEffect } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  UserCheck,
  Award,
  Users,
  MessageSquare,
  Languages,
  Layers,
  Zap,
  LogOut,
  User as UserIcon,
  Crown,
  Menu,
  X
} from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCurrentUser } from "@/features/auth/api/me";
import { getLevelTierInfo } from "@/features/dashboard/lib/levelTiers";
import { useLogout } from "@/features/auth/api/logout";
import { useMyTierSubscription } from "@/features/tiers/api";
import { getFullName, getInitials } from "@/shared/lib/format";

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/courses", label: "Courses", icon: BookOpen },
  { to: "/enrollments", label: "Enrollments", icon: UserCheck },
  { to: "/certificates", label: "Certificates", icon: Award },
  { to: "/users", label: "Users", icon: Users },
  { to: "/posts", label: "Posts", icon: MessageSquare },
  { to: "/languages", label: "Languages", icon: Languages },
  { to: "/tiers", label: "Tiers", icon: Layers },
];

export function DashboardLayout() {
  const { user: authUser } = useAuth();
  const { data: freshUser } = useCurrentUser();
  const user = freshUser || authUser;

  const userLevel = user?.level ?? 1;
  const tier = getLevelTierInfo(userLevel);

  const navigate = useNavigate();
  const { mutate: logout, isPending } = useLogout();
  const { data: subscription } = useMyTierSubscription();
  const hasPro = subscription?.status === "active";

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownTimeoutId, setDropdownTimeoutId] = useState<number | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const handleMouseEnter = () => {
    if (dropdownTimeoutId) {
      clearTimeout(dropdownTimeoutId);
      setDropdownTimeoutId(null);
    }
    setIsDropdownOpen(true);
  };

  const handleMouseLeave = () => {
    const timer = window.setTimeout(() => {
      setIsDropdownOpen(false);
    }, 1000); // 1 second delay
    setDropdownTimeoutId(timer);
  };

  useEffect(() => {
    return () => {
      if (dropdownTimeoutId) {
        clearTimeout(dropdownTimeoutId);
      }
    };
  }, [dropdownTimeoutId]);

  const handleLogout = () => {
    logout(undefined, {
      onSettled: () => navigate("/login", { replace: true }),
    });
  };

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[260px_1fr] bg-slate-50/50">
      <aside className="hidden border-r border-border/50 bg-white/80 backdrop-blur-xl md:flex md:flex-col shadow-sm">
        <Link to="/" className="flex h-16 items-center border-b border-border/50 px-6 font-extrabold text-xl tracking-tight text-primary gap-2.5 group">
          <div className="bg-primary/10 p-1.5 rounded-lg transition-transform duration-300 group-hover:scale-105">
            <Zap className="w-5 h-5 text-primary fill-primary" />
          </div>
          Lingue Pro
        </Link>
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
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label="Toggle menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="md:hidden flex items-center gap-2.5 font-extrabold text-lg tracking-tight text-primary group">
              <div className="bg-primary/10 p-1.5 rounded-lg transition-transform duration-300 group-hover:scale-105">
                <Zap className="w-4.5 h-4.5 text-primary fill-primary" />
              </div>
              Lingue Pro
            </Link>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                {/* Gamification Stats (XP and Level) */}
                <div className="flex items-center gap-2 mr-1">
                  {/* Level Badge */}
                  <div className={cn(
                    "flex items-center gap-1.5 rounded-full border px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold shadow-sm hover:scale-105 transition-all duration-200 cursor-default",
                    tier.headerBadgeClass
                  )}>
                    <tier.icon className={cn("h-3.5 w-3.5", tier.headerIconClass)} />
                    <span>{user.level ?? 1} рівень ({tier.title})</span>
                  </div>

                  {/* XP Pill */}
                  <div className="flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold text-emerald-700 shadow-sm hover:scale-105 transition-all duration-200 cursor-default">
                    <Zap className="h-3.5 w-3.5 text-emerald-500 fill-emerald-500" />
                    <span>{user.total_xp ?? 0} XP</span>
                  </div>
                </div>

                <div
                  onMouseEnter={handleMouseEnter}
                  onMouseLeave={handleMouseLeave}
                  className="relative flex items-center gap-2 cursor-pointer"
                >
                  <span
                    className={cn(
                      "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold sm:inline-flex",
                      hasPro
                        ? "border-amber-400/40 bg-amber-400/15 text-amber-700"
                        : "border-border bg-muted/70 text-muted-foreground",
                    )}
                  >
                    {hasPro ? <Crown className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> : null}
                    {hasPro ? "Pro" : "Free"}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary overflow-hidden text-xs font-semibold text-primary-foreground">
                    {(() => {
                      const avatarUrl = localStorage.getItem(`mock_avatar_${user?.id}`) || user?.profile_image_url;
                      if (avatarUrl && !avatarUrl.includes("profileimageurl.com")) {
                        return <img src={avatarUrl} alt="User avatar" className="h-full w-full object-cover" />;
                      }
                      return getInitials(user.name, user.surname);
                    })()}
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
                  <div
                    className={cn(
                      "absolute right-0 top-full mt-2 w-56 rounded-xl border border-border/50 bg-white p-1.5 shadow-xl z-50 transition-all duration-250 origin-top-right",
                      isDropdownOpen
                        ? "opacity-100 scale-100 block animate-in fade-in zoom-in-95"
                        : "opacity-0 scale-95 hidden"
                    )}
                  >
                    <div className="mb-1 rounded-lg bg-muted/60 px-3 py-2">
                      <div className="flex items-center justify-between mb-1 border-b border-border/40 pb-1">
                        <p className="text-xs font-semibold text-foreground">
                          Тариф: {hasPro ? "Pro" : "Free"}
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          {hasPro ? "Преміум" : "Базовий"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-medium mt-1">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Zap className="h-3 w-3 text-emerald-500 fill-emerald-500" /> Досвід:
                        </span>
                        <span className="font-bold text-emerald-600">{user.total_xp ?? 0} XP</span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-medium mt-1">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <tier.icon className={cn("h-3 w-3", tier.headerIconClass)} /> Статус:
                        </span>
                        <span className="font-bold" style={{ color: tier.glowColor.replace(/0\.\d+/, "1") }}>
                          {tier.title} (Lvl {user.level ?? 1})
                        </span>
                      </div>
                    </div>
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
              </>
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

      {/* Mobile Drawer Backdrop */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Drawer Panel */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[280px] bg-white p-5 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out md:hidden",
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between pb-5 border-b border-border/50 mb-4">
          <Link
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-2.5 font-extrabold text-xl tracking-tight text-primary group"
          >
            <div className="bg-primary/10 p-1.5 rounded-lg">
              <Zap className="w-5 h-5 text-primary fill-primary" />
            </div>
            Lingue Pro
          </Link>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="p-1.5 rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto pr-1">
          <ul className="flex flex-col gap-0.5">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === "/dashboard"}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 mb-1",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                        : "text-muted-foreground hover:bg-primary/10 hover:text-primary",
                    )
                  }
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        
        {user && (
          <div className="border-t border-border/50 pt-4 mt-auto">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary overflow-hidden text-xs font-semibold text-primary-foreground">
                {(() => {
                  const avatarUrl = localStorage.getItem(`mock_avatar_${user?.id}`) || user?.profile_image_url;
                  if (avatarUrl && !avatarUrl.includes("profileimageurl.com")) {
                    return <img src={avatarUrl} alt="User avatar" className="h-full w-full object-cover" />;
                  }
                  return getInitials(user.name, user.surname);
                })()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate">
                  {getFullName(user.name, user.surname)}
                </p>
                <p className="text-[10px] text-muted-foreground truncate">
                  {user.email}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


