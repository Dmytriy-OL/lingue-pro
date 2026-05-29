import { Link } from "react-router-dom";
import { ArrowRight, Award, BarChart3, BookOpen, CheckCircle2, Flame, GraduationCap, Sparkles, Target, Trophy, Zap } from "lucide-react";
import { PageHeader } from "@/shared/components/PageHeader";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getFullName } from "@/shared/lib/format";
import { useDashboardStats } from "@/features/dashboard/api";
import { getLevelTierInfo } from "../lib/levelTiers";

export function DashboardPage() {
  const { user } = useAuth();
  const { data: stats, isLoading } = useDashboardStats();
  const totalXp = stats?.total_xp ?? 0;
  const level = stats?.level ?? 1;
  const xpProgress = stats?.xp_progress_percent ?? 0;
  const xpCurrentLevel = stats?.xp_current_level ?? 0;
  const xpNextLevel = stats?.xp_next_level ?? 100;
  
  const tier = getLevelTierInfo(level);
  const iconColor = tier.glowColor.replace(/0\.\d+/, "1");

  return (
    <section className="flex flex-col gap-8">
      <PageHeader
        title={`Привіт${user ? `, ${getFullName(user.name, user.surname)}` : ""}!`}
        description="Твоя статистика навчання, XP-баланс і прогрес у Lingue Pro."
      />

      <div className={`overflow-hidden rounded-[2rem] border transition-all duration-300 bg-gradient-to-br ${tier.gradientClass} p-6 text-primary-foreground ${tier.shadowClass}`}>
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
              <tier.icon className="h-3.5 w-3.5" />
              Мій XP-баланс — {tier.title}
            </span>
            <div className="mt-5 flex flex-wrap items-end gap-4">
              <h2 className="text-6xl font-black tracking-tight md:text-7xl">{isLoading ? "..." : totalXp}</h2>
              <p className="pb-3 text-xl font-bold text-white/80">XP накопичено</p>
            </div>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/80">
              XP — це твоє досягнення. Вони нараховуються тільки за першу правильну відповідь на завдання, тому баланс показує реальний прогрес.
            </p>
          </div>

          <div className="rounded-3xl border border-white/20 bg-white/15 p-5 backdrop-blur">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-white/75">Поточний рівень</p>
                <p className="mt-1 text-4xl font-black">{tier.title} (Lvl {level})</p>
              </div>
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg transition-transform duration-300 hover:rotate-12" style={{ color: iconColor }}>
                <tier.icon className="h-8 w-8" />
              </div>
            </div>
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs font-bold">
                <span>До наступного рівня</span>
                <span>{xpCurrentLevel}/{xpNextLevel} XP</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/20">
                <div className="h-full rounded-full bg-white shadow-sm" style={{ width: `${xpProgress}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard 
          label="Правильних вправ"
          value={String(stats?.completed_exercises ?? 0)}
          hint="Зараховані завдання"
          icon={<CheckCircle2 className="h-5 w-5 text-emerald-500" />}
        />
        <StatCard 
          label="Усього спроб"
          value={String(stats?.total_attempts ?? 0)}
          hint="Твоя активність"
          icon={<Target className="h-5 w-5 text-blue-500" />}
        />
        <StatCard 
          label="Мої курси"
          value={String(stats?.enrolled_courses ?? 0)}
          hint={`${stats?.completed_courses ?? 0} завершено`}
          icon={<BookOpen className="h-5 w-5 text-violet-500" />}
        />
        <StatCard
          label="Середній прогрес"
          value={`${stats?.average_course_progress ?? 0}%`}
          hint="По всіх курсах"
          icon={<BarChart3 className="h-5 w-5 text-orange-500" />}
        />
      </div>

      {/* Main Content Area */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        
        {/* Continue Learning */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <h2 className="text-xl font-semibold tracking-tight">Продовжити навчання</h2>
          <div className="flex flex-col gap-6 rounded-2xl border bg-card p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <GraduationCap className="h-5 w-5 text-primary" />
                </span>
                <span className="font-medium text-muted-foreground">{stats?.latest_course_title ? "Останній активний курс" : "Курси очікують на тебе"}</span>
              </div>
              <h3 className="mb-1 text-2xl font-bold">{stats?.latest_course_title ?? "Обери курс і почни збирати XP"}</h3>
              <p className="text-muted-foreground">
                {stats?.latest_course_title ? "Повертайся до курсу та добирай XP за нові правильні відповіді." : "Після першого запису на курс тут зʼявиться швидке продовження."}
              </p>
              
              <div className="mt-4 flex items-center gap-4">
                <div className="h-2 w-full max-w-[220px] overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-primary" style={{ width: `${stats?.latest_course_progress ?? 0}%` }} />
                </div>
                <span className="text-sm font-medium">{stats?.latest_course_progress ?? 0}%</span>
              </div>
            </div>
            
            <Link 
              to={stats?.latest_course_id ? `/courses/${stats.latest_course_id}/learn` : "/courses"}
              className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-8 text-base font-semibold text-primary-foreground shadow transition hover:bg-primary/90"
            >
              {stats?.latest_course_id ? "Продовжити" : "Знайти курс"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Recommended Topics */}
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold tracking-tight">Мотивація</h2>
          <div className="flex flex-col gap-3">
            <RecommendedCard title="XP-мисливець" level={`Зібрано ${totalXp} XP`} icon={<Trophy className="h-5 w-5 text-yellow-500" />} />
            <RecommendedCard title="Серія відповідей" level={`${stats?.completed_exercises ?? 0} вправ пройдено`} icon={<Flame className="h-5 w-5 text-orange-500" />} />
            <RecommendedCard title="Мета рівня" level={`${xpNextLevel - xpCurrentLevel} XP до Level ${level + 1}`} icon={<Award className="h-5 w-5 text-indigo-500" />} />
          </div>
        </div>

      </div>
    </section>
  );
}

function StatCard({ label, value, hint, icon }: { label: string; value: string; hint: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function RecommendedCard({ title, level, icon }: { title: string; level: string; icon: React.ReactNode }) {
  return (
    <Link to="/courses" className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm transition-all hover:bg-muted/50">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">{icon}</span>
        <div>
          <h4 className="font-semibold">{title}</h4>
          <p className="text-xs text-muted-foreground">{level}</p>
        </div>
      </div>
      <div className="text-muted-foreground">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="m9 18 6-6-6-6"/></svg>
      </div>
    </Link>
  );
}
