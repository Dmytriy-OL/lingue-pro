import { Outlet, Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/authStore";
import { BookOpen, LogOut, LayoutDashboard, LogIn, UserPlus, Zap } from "lucide-react";

export function PublicLayout() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const isAuthenticated = Boolean(accessToken);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Premium Sticky Header */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-background/85 backdrop-blur-md dark:border-slate-800/80">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-extrabold text-xl tracking-tight text-primary group">
            <div className="bg-primary/10 p-1.5 rounded-lg transition-transform duration-300 group-hover:scale-105">
              <Zap className="w-5 h-5 text-primary fill-primary" />
            </div>
            Lingue Pro
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-400">
            <Link to="/courses" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Каталог курсів
            </Link>
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Методика
            </a>
            <a href="#stats" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Статистика
            </a>
            <a href="#faq" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Питання та відповіді
            </a>
          </nav>

          {/* Auth Conditional Actions */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Link
                  to="/dashboard"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-md shadow-indigo-600/15 transition-all hover:bg-indigo-500 hover:shadow-indigo-600/25 hover:-translate-y-0.5"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Панель
                </Link>
                
                {/* User avatar badge */}
                <Link
                  to="/profile"
                  className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 border border-indigo-200/50 text-indigo-700 font-bold text-sm dark:bg-indigo-950/40 dark:border-indigo-900/50 dark:text-indigo-400"
                  title={user?.email ?? "Мій профіль"}
                >
                  {user?.name ? user.name[0]?.toUpperCase() : user?.email?.[0]?.toUpperCase() ?? "U"}
                </Link>

                <button
                  onClick={handleLogout}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-rose-600 transition dark:border-slate-800 dark:hover:bg-slate-900"
                  title="Вийти з акаунту"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex h-9 items-center justify-center rounded-xl px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <LogIn className="h-3.5 w-3.5 mr-1.5" />
                  Увійти
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-9 items-center justify-center rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-md shadow-indigo-600/10 transition-all hover:bg-indigo-500 hover:shadow-indigo-600/20 hover:-translate-y-0.5"
                >
                  <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                  Почати
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Rich Multi-column Footer */}
      <footer className="border-t border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/50 py-12 md:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4 mb-8">
            <div className="space-y-4">
              <Link to="/" className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow">
                  <BookOpen className="h-4 w-4" />
                </div>
                <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  Lingue Pro
                </span>
              </Link>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs">
                Інноваційна екосистема вивчення іноземних мов за допомогою гейміфікації та інтервальних повторень.
              </p>
            </div>
            
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4">Навчання</h4>
              <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
                <li>
                  <Link to="/courses" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Каталог курсів</Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Реєстрація студента</Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Особистий кабінет</Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4">Платформа</h4>
              <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
                <li>
                  <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Наша методика</a>
                </li>
                <li>
                  <a href="#stats" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Статистика успішності</a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Запитання та відповіді</a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4">Інформація</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Дипломний проєкт з розробки веб-платформи для навчання. Створено з фокусом на інтерактивність, сучасні стандарти безпеки та гейміфікацію навчального процесу.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
            <p>
              © {new Date().getFullYear()} Lingue Pro. Усі права захищено.
            </p>
            <p className="font-semibold text-slate-500 dark:text-slate-400">
              Виконано в рамках дипломної роботи
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

