import { useNavigate } from "react-router-dom";
import { GraduationCap, Users, ArrowRight, Sparkles } from "lucide-react";
import { PageHeader } from "@/shared/components/PageHeader";
import { useLanguages } from "@/features/languages/api";

function formatCoursesCount(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 19) {
    return `${count} курсів`;
  }
  if (mod10 === 1) {
    return `${count} курс`;
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return `${count} курси`;
  }
  return `${count} курсів`;
}

function formatStudentsCount(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 19) {
    return `${count} студентів`;
  }
  if (mod10 === 1) {
    return `${count} студент`;
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return `${count} студенти`;
  }
  return `${count} студентів`;
}

export function LanguagesListPage() {
  const navigate = useNavigate();
  const { data: languages = [], isLoading } = useLanguages();

  const getLanguageDetails = (isoCode: string) => {
    const iso = isoCode.toUpperCase();
    if (iso === "EN") {
      return {
        flag: "🇬🇧",
        colorTheme: "from-blue-500/5 via-indigo-500/10 to-purple-500/5 hover:shadow-indigo-500/15 hover:border-indigo-400/50",
        badgeColor: "bg-indigo-500/10 text-indigo-700 border-indigo-200/30",
        glowColor: "group-hover:text-indigo-500",
        iconColor: "text-indigo-500 bg-indigo-500/10"
      };
    } else if (iso === "DE") {
      return {
        flag: "🇩🇪",
        colorTheme: "from-amber-500/5 via-yellow-500/10 to-orange-500/5 hover:shadow-amber-500/15 hover:border-amber-400/50",
        badgeColor: "bg-amber-500/10 text-amber-700 border-amber-200/30",
        glowColor: "group-hover:text-amber-600",
        iconColor: "text-amber-600 bg-amber-500/10"
      };
    } else if (iso === "PL") {
      return {
        flag: "🇵🇱",
        colorTheme: "from-rose-500/5 via-pink-500/10 to-red-500/5 hover:shadow-rose-500/15 hover:border-rose-400/50",
        badgeColor: "bg-rose-500/10 text-rose-700 border-rose-200/30",
        glowColor: "group-hover:text-rose-500",
        iconColor: "text-rose-500 bg-rose-500/10"
      };
    }
    return {
      flag: "🌐",
      colorTheme: "from-slate-500/5 via-slate-500/10 to-slate-500/5 hover:shadow-slate-500/15 hover:border-slate-400/50",
      badgeColor: "bg-slate-500/10 text-slate-700 border-slate-200/30",
      glowColor: "group-hover:text-slate-500",
      iconColor: "text-slate-500 bg-slate-500/10"
    };
  };

  return (
    <section className="flex flex-col gap-8">
      <PageHeader
        title="Кабінет Мов"
        description="Оберіть мову навчання, щоб переглянути доступні курси та розпочати свій шлях до досконалості."
      />

      {/* Hero Banner with Sparkles */}
      <div className="overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/10 via-card to-background p-6 shadow-sm md:p-8">
        <div className="flex flex-col gap-4 max-w-3xl">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Відкрий світ без кордонів
          </span>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
              Твій інтерактивний мовний путівник
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground md:text-base">
              Кожна картка нижче представляє цілу екосистему навчання. Оберіть мову та миттєво відфільтруйте
              всі доступні курси відповідно до ваших вподобань.
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        // Premium Skeleton Loader
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-72 rounded-3xl border border-border bg-card/50 p-6 animate-pulse"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="h-16 w-16 rounded-2xl bg-muted" />
                <div className="h-6 w-20 rounded-full bg-muted" />
              </div>
              <div className="h-6 w-2/3 bg-muted rounded mb-3" />
              <div className="h-4 w-1/2 bg-muted rounded mb-8" />
              <div className="flex items-center justify-between border-t border-border pt-4">
                <div className="h-4 w-16 bg-muted rounded" />
                <div className="h-4 w-16 bg-muted rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        // Premium Interactive Grid
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {languages.map((lang) => {
            const details = getLanguageDetails(lang.iso_code);
            return (
              <div
                key={lang.id}
                onClick={() => navigate(`/courses?languageId=${lang.id}`)}
                className={`group relative flex h-72 cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-border/50 bg-gradient-to-br ${details.colorTheme} p-6 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl`}
              >
                {/* 3D flag and Badge row */}
                <div className="flex items-start justify-between">
                  <div className="text-5xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 select-none">
                    {details.flag}
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${details.badgeColor}`}>
                    {lang.iso_code.toUpperCase()}
                  </span>
                </div>

                {/* Card Title & Desc */}
                <div className="mt-6 flex-1">
                  <h3 className="text-xl font-bold tracking-tight group-hover:text-primary transition-colors">
                    {lang.name_uk}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 font-medium">
                    {lang.name_en} — Language Room
                  </p>
                </div>

                {/* Statistics panel */}
                <div className="flex items-center justify-between border-t border-border/40 pt-4 mt-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <GraduationCap className="h-4 w-4 text-primary" />
                    <span>{formatCoursesCount(lang.course_count)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <Users className="h-4 w-4 text-emerald-500" />
                    <span>{formatStudentsCount(lang.student_count)}</span>
                  </div>
                </div>

                {/* Slide-in arrow indicator on hover */}
                <div className={`absolute bottom-6 right-6 opacity-0 translate-x-4 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0 ${details.glowColor}`}>
                  <ArrowRight className="h-5 w-5" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
