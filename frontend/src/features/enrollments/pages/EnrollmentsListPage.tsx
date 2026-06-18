import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Clock, GraduationCap, Layers3, Sparkles, Trash2, Heart, CheckCircle2 } from "lucide-react";

import { useMyEnrollments, useUnenrollCourse } from "@/features/enrollments/api";
import type { CourseEnrollment } from "@/features/enrollments/types";
import { useMyFavorites, useRemoveFavorite } from "@/features/courses/api";
import type { CourseFavorite } from "@/features/courses/types";


export function EnrollmentsListPage() {
  const [activeTab, setActiveTab] = useState<"enrolled" | "favorites">("enrolled");
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");

  const { data, isLoading, isError, error, isFetching } = useMyEnrollments({
    page: 1,
    items_per_page: 24,
  });

  const {
    data: favoritesData,
    isLoading: isFavoritesLoading,
    isError: isFavoritesError,
    error: favoritesError,
    isFetching: isFavoritesFetching,
  } = useMyFavorites({
    page: 1,
    items_per_page: 24,
  });

  const { mutate: removeFavorite } = useRemoveFavorite();

  const enrollments = data?.data ?? [];
  const favorites = favoritesData?.data ?? [];

  const completedCount = enrollments.filter((enrollment) => enrollment.progress_percent === 100 || enrollment.status === "completed").length;
  const activeCount = enrollments.length - completedCount;
  const averageProgress = enrollments.length > 0
    ? Math.round(enrollments.reduce((total, enrollment) => total + enrollment.progress_percent, 0) / enrollments.length)
    : 0;

  const currentIsLoading = activeTab === "enrolled" ? isLoading : isFavoritesLoading;
  const currentIsError = activeTab === "enrolled" ? isError : isFavoritesError;
  const currentError = activeTab === "enrolled" ? error : favoritesError;
  const currentIsFetching = activeTab === "enrolled" ? isFetching : isFavoritesFetching;

  const filteredEnrollments = enrollments.filter((enrollment) => {
    const isCompleted = enrollment.progress_percent === 100 || enrollment.status === "completed";
    if (filter === "active") return !isCompleted;
    if (filter === "completed") return isCompleted;
    return true;
  });

  return (
    <section className="relative -m-4 overflow-hidden rounded-[2rem] bg-gradient-to-br from-background via-primary/5 to-indigo-500/10 p-4 md:-m-6 md:p-6">
      <div className="pointer-events-none absolute -right-28 top-16 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-28 top-96 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

      <div className="relative flex flex-col gap-7">
        <div className="overflow-hidden rounded-[2rem] border border-white/40 bg-card/90 shadow-2xl shadow-primary/10 backdrop-blur">
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-primary to-indigo-600 p-7 text-primary-foreground md:p-10">
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/15 blur-sm" />
            <div className="absolute -bottom-24 left-16 h-72 w-72 rounded-full bg-cyan-300/15 blur-sm" />
            <div className="relative grid gap-8 lg:grid-cols-[1fr_360px] lg:items-end">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Мої курси
                </span>
                <h1 className="mt-5 max-w-4xl text-4xl font-black tracking-tight md:text-6xl">
                  Курси, на які ти записався
                </h1>
                <p className="mt-5 max-w-3xl text-base leading-8 text-white/85 md:text-lg">
                  Тут зібрані твої active навчальні маршрути, прогрес проходження та швидкий перехід до матеріалів курсу.
                </p>
              </div>

              <div className="rounded-3xl border border-white/25 bg-white/15 p-5 shadow-2xl shadow-black/10 backdrop-blur-xl">
                <p className="text-sm text-white/75">Середній прогрес</p>
                <p className="mt-2 text-5xl font-black">{averageProgress}%</p>
                <div className="mt-4 h-2 rounded-full bg-white/20">
                  <div className="h-full rounded-full bg-white shadow-lg shadow-white/20" style={{ width: `${averageProgress}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard icon={<BookOpen className="h-5 w-5" />} label="Усього курсів" value={String(data?.total_count ?? 0)} />
            <MetricCard icon={<Sparkles className="h-5 w-5" />} label="Активні" value={String(activeCount)} />
            <MetricCard icon={<GraduationCap className="h-5 w-5" />} label="Завершені" value={String(completedCount)} />
            <MetricCard icon={<Layers3 className="h-5 w-5" />} label="Прогрес" value={`${averageProgress}%`} />
          </div>
        </div>

        <div className="rounded-[2rem] border border-border/70 bg-card/90 p-6 shadow-xl shadow-primary/5 backdrop-blur md:p-8">
          <div className="flex flex-col gap-4 border-b border-border/50 pb-5 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
                Навчання
              </span>
              <div className="mt-4 flex flex-wrap gap-4 items-center">
                <button
                  type="button"
                  onClick={() => setActiveTab("enrolled")}
                  className={`text-2xl font-black tracking-tight md:text-3xl transition-all ${
                    activeTab === "enrolled" ? "text-foreground scale-100" : "text-muted-foreground/50 hover:text-foreground scale-95"
                  }`}
                >
                  Мої записані курси
                </button>
                <span className="text-2xl font-black tracking-tight md:text-3xl text-muted-foreground/20">/</span>
                <button
                  type="button"
                  onClick={() => setActiveTab("favorites")}
                  className={`text-2xl font-black tracking-tight md:text-3xl transition-all ${
                    activeTab === "favorites" ? "text-foreground scale-100" : "text-muted-foreground/50 hover:text-foreground scale-95"
                  }`}
                >
                  Курси, які сподобалися
                </button>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {activeTab === "enrolled"
                  ? "Продовжуй навчання з того місця, де зупинився."
                  : "Курси, які ви додали до списку улюблених."}
              </p>
            </div>
            {currentIsFetching && !currentIsLoading ? <span className="text-sm text-muted-foreground">Оновлюю список...</span> : null}
          </div>

          {currentIsLoading ? (
            <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-72 animate-pulse rounded-3xl bg-muted/70" />
              ))}
            </div>
          ) : currentIsError ? (
            <div className="mt-7 rounded-3xl border border-destructive/20 bg-destructive/10 p-6 text-sm font-medium text-destructive">
              {currentError?.message}
            </div>
          ) : activeTab === "enrolled" ? (
            enrollments.length === 0 ? (
              <div className="mt-7 rounded-3xl border border-dashed bg-background/70 p-10 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <BookOpen className="h-7 w-7" />
                </div>
                <h3 className="mt-4 text-xl font-bold">Ти ще не записався на курси</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                  Обери курс у каталозі та почни навчання. Після запису він з’явиться на цій сторінці.
                </p>
                <Link
                  to="/courses"
                  className="mt-5 inline-flex h-11 items-center justify-center rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
                >
                  Перейти до каталогу
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    onClick={() => setFilter("all")}
                    className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                      filter === "all"
                        ? "bg-gradient-to-r from-primary to-indigo-600 text-white shadow-md shadow-primary/25 scale-100"
                        : "bg-muted hover:bg-muted/80 text-muted-foreground scale-95"
                    }`}
                  >
                    Усі ({enrollments.length})
                  </button>
                  <button
                    onClick={() => setFilter("active")}
                    className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                      filter === "active"
                        ? "bg-gradient-to-r from-primary to-indigo-600 text-white shadow-md shadow-primary/25 scale-100"
                        : "bg-muted hover:bg-muted/80 text-muted-foreground scale-95"
                    }`}
                  >
                    В процесі ({activeCount})
                  </button>
                  <button
                    onClick={() => setFilter("completed")}
                    className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                      filter === "completed"
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25 scale-100"
                        : "bg-muted hover:bg-muted/80 text-muted-foreground scale-95"
                    }`}
                  >
                    Завершені ({completedCount})
                  </button>
                </div>

                {filteredEnrollments.length === 0 ? (
                  filter === "completed" ? (
                    <div className="rounded-3xl border border-dashed bg-background/70 p-10 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
                        <GraduationCap className="h-7 w-7 animate-bounce" />
                      </div>
                      <h3 className="mt-4 text-xl font-bold">Немає завершених курсів</h3>
                      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                        Продовжуй навчання, щоб завершити свій перший курс на 100%!
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-3xl border border-dashed bg-background/70 p-10 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Sparkles className="h-7 w-7 animate-pulse" />
                      </div>
                      <h3 className="mt-4 text-xl font-bold">Усі курси завершено!</h3>
                      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                        Вітаємо! Ти пройшов усі свої курси. Обери нові курси в каталозі.
                      </p>
                      <Link
                        to="/courses"
                        className="mt-5 inline-flex h-11 items-center justify-center rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
                      >
                        Перейти до каталогу
                      </Link>
                    </div>
                  )
                ) : (
                  <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {filteredEnrollments.map((enrollment) => (
                      <EnrollmentCard key={enrollment.id} enrollment={enrollment} />
                    ))}
                  </div>
                )}
              </div>
            )
          ) : (
            favorites.length === 0 ? (
              <div className="mt-7 rounded-3xl border border-dashed bg-background/70 p-10 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Heart className="h-7 w-7 animate-pulse text-rose-500" />
                </div>
                <h3 className="mt-4 text-xl font-bold">У вас ще немає улюблених курсів</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                  Перегляньте наш каталог курсів та вподобайте ті, які вам подобаються, натиснувши на сердечко.
                </p>
                <Link
                  to="/courses"
                  className="mt-5 inline-flex h-11 items-center justify-center rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
                >
                  Перейти до каталогу
                </Link>
              </div>
            ) : (
              <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {favorites.map((favorite) => (
                  <FavoriteCard
                    key={favorite.id}
                    favorite={favorite}
                    onRemove={(courseId) => removeFavorite(courseId)}
                  />
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}

function EnrollmentCard({ enrollment }: { enrollment: CourseEnrollment }) {
  const course = enrollment.course;
  const progress = Math.min(Math.max(enrollment.progress_percent, 0), 100);
  const isCompleted = progress === 100 || enrollment.status === "completed";
  const { mutate: unenroll, isPending, isSuccess } = useUnenrollCourse();

  // Instantly hide the card once the unsubscribe request succeeds
  if (isSuccess) {
    return null;
  }

  return (
    <article 
      className={`group flex h-full flex-col overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
        isCompleted
          ? "border-emerald-500/30 bg-emerald-500/[0.02] shadow-sm hover:border-emerald-500/50 hover:shadow-emerald-500/5"
          : "border-border/70 bg-background/80 shadow-sm hover:border-primary/30 hover:shadow-primary/10"
      }`}
    >
      <div className={`relative h-44 shrink-0 overflow-hidden p-5 text-primary-foreground ${
        course.is_premium 
          ? "bg-gradient-to-br from-amber-500 via-orange-500 to-indigo-700" 
          : "bg-gradient-to-br from-primary via-blue-500 to-indigo-600"
      }`}>
        {course.image_url ? (
          <img
            src={course.image_url}
            alt={course.title}
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 opacity-80"
          />
        ) : null}
        <div className={`absolute inset-0 ${
          course.is_premium 
            ? "bg-gradient-to-br from-slate-950/55 via-amber-700/40 to-indigo-900/55" 
            : "bg-gradient-to-br from-slate-950/45 via-primary/30 to-indigo-700/45"
        }`} />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2 z-10">
          <span className="rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
            Level {course.level}
          </span>
          {isCompleted ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200 backdrop-blur">
              <CheckCircle2 className="h-3 w-3" /> Завершено
            </span>
          ) : (
            <span className="rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
              {enrollment.status}
            </span>
          )}
        </div>
        <h3 className="absolute bottom-4 left-4 right-4 line-clamp-2 text-xl font-black leading-6 text-white z-10">
          {course.title}
        </h3>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">{course.description}</p>

        <div className="mt-auto pt-5">
          <div className="grid grid-cols-2 gap-3">
            <SmallInfo icon={<Clock className="h-4 w-4" />} label="Тривалість" value={`${course.estimated_hours} год.`} />
            <SmallInfo icon={<Sparkles className="h-4 w-4" />} label="Складність" value={`${course.difficulty_score}/10`} />
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold">
              <span className="text-muted-foreground">Прогрес проходження</span>
              <span className={isCompleted ? "text-emerald-600 dark:text-emerald-400 font-bold" : ""}>
                {progress}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  isCompleted 
                    ? "bg-gradient-to-r from-emerald-500 to-teal-600 shadow-sm shadow-emerald-500/20" 
                    : "bg-gradient-to-r from-primary to-indigo-600 shadow-sm"
                }`} 
                style={{ width: `${progress}%` }} 
              />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Ви точно хочете відписатися від курсу?")) {
                  unenroll(course.id);
                }
              }}
              disabled={isPending}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/10 text-destructive transition hover:bg-destructive hover:text-white disabled:opacity-50"
              title="Відписатися від курсу"
            >
              <Trash2 className="h-5 w-5" />
            </button>
            <Link
              to={`/courses/${course.id}/learn`}
              className={`inline-flex h-11 w-full items-center justify-center rounded-2xl px-5 text-sm font-bold shadow-lg transition duration-200 hover:-translate-y-0.5 ${
                isCompleted
                  ? "bg-[#00e204] text-slate-950 shadow-[#00e204]/10 hover:bg-[#00d003] hover:shadow-[#00e204]/25"
                  : "bg-primary text-primary-foreground shadow-primary/20 hover:bg-primary/90"
              }`}
            >
              {isCompleted ? "Повторити матеріал" : "Розпочати курс"}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function MetricCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="group flex items-center gap-3 rounded-2xl border border-border/60 bg-gradient-to-br from-background to-muted/40 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="rounded-xl bg-primary/10 p-2 text-primary shadow-sm transition group-hover:bg-primary group-hover:text-primary-foreground">{icon}</div>
      <div>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold">{value}</p>
      </div>
    </div>
  );
}

function SmallInfo({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-muted/30 p-3">
      <div className="flex items-center gap-2 text-primary">
        {icon}
        <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      </div>
      <p className="mt-1 text-sm font-bold">{value}</p>
    </div>
  );
}

function FavoriteCard({ favorite, onRemove }: { favorite: CourseFavorite; onRemove: (courseId: number) => void }) {
  const course = favorite.course;
  if (!course) return null;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/70 bg-background/80 shadow-sm transition hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10">
      <div className={`relative h-44 shrink-0 overflow-hidden p-5 text-primary-foreground ${course.is_premium ? "bg-gradient-to-br from-amber-500 via-orange-500 to-indigo-700" : "bg-gradient-to-br from-primary via-blue-500 to-indigo-600"}`}>
        {course.image_url ? (
          <img
            src={course.image_url}
            alt={course.title}
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 opacity-80"
          />
        ) : null}
        <div className={`absolute inset-0 ${course.is_premium ? "bg-gradient-to-br from-slate-950/55 via-amber-700/40 to-indigo-900/55" : "bg-gradient-to-br from-slate-950/45 via-primary/30 to-indigo-700/45"}`} />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2 z-10">
          <span className="rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
            Level {course.level}
          </span>
          {course.is_premium ? (
            <span className="rounded-full border border-amber-500/35 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200 backdrop-blur">
              Pro
            </span>
          ) : (
            <span className="rounded-full border border-emerald-500/35 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200 backdrop-blur">
              Free
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => onRemove(course.id)}
          className="absolute right-4 top-4 rounded-full bg-white/15 p-2 backdrop-blur transition hover:bg-white/25 active:scale-95 text-white z-10"
          title="Видалити з улюблених"
        >
          <Heart className="h-4.5 w-4.5 fill-rose-500 text-rose-500" />
        </button>
        <h3 className="absolute bottom-4 left-4 right-4 line-clamp-2 text-xl font-black leading-6 text-white z-10">
          {course.title}
        </h3>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">{course.description}</p>

        <div className="mt-auto pt-5">
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-3">
              <div className="flex items-center gap-2 text-primary">
                <Clock className="h-4 w-4" />
                <span className="text-xs font-semibold text-muted-foreground">Тривалість</span>
              </div>
              <p className="mt-1 text-sm font-bold">{course.estimated_hours} год.</p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-3">
              <div className="flex items-center gap-2 text-primary">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-semibold text-muted-foreground">Складність</span>
              </div>
              <p className="mt-1 text-sm font-bold">{course.difficulty_score}/10</p>
            </div>
          </div>

          <Link
            to={`/courses/${course.id}`}
            className="inline-flex h-11 w-full items-center justify-center rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
          >
            Переглянути курс
          </Link>
        </div>
      </div>
    </article>
  );
}
