import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  GraduationCap,
  Headphones,
  Layers3,
  PlayCircle,
  Sparkles,
} from "lucide-react";

import { useCourse, useEnrollCourse } from "@/features/courses/api";
import type { CourseUnitPreview, LessonPreview } from "@/features/courses/types";

const formatter = new Intl.NumberFormat("uk-UA", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: course, isLoading, error } = useCourse(id ?? "");
  const enrollCourse = useEnrollCourse();

  const handleEnroll = async () => {
    if (!id) return;
    await enrollCourse.mutateAsync(id);
  };

  if (isLoading) {
    return (
      <section className="flex flex-col gap-6">
        <div className="h-10 w-40 animate-pulse rounded-xl bg-muted" />
        <div className="h-80 animate-pulse rounded-3xl bg-muted" />
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="h-96 animate-pulse rounded-2xl bg-muted" />
          <div className="h-80 animate-pulse rounded-2xl bg-muted" />
        </div>
      </section>
    );
  }

  if (error || !course) {
    return (
      <section className="flex min-h-[420px] flex-col items-center justify-center gap-4 rounded-2xl border border-dashed bg-card p-8 text-center">
        <h1 className="text-2xl font-semibold">Курс не знайдено</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          {error?.message ?? "Можливо, курс ще не опублікований або був видалений."}
        </p>
        <Link
          to="/courses"
          className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          Повернутися до курсів
        </Link>
      </section>
    );
  }

  const lessons = [...course.lessons].sort((a, b) => a.position - b.position);
  const units = [...(course.units ?? [])].sort((a, b) => a.position - b.position);
  const outcomes = [...(course.learning_outcomes ?? [])].sort((a, b) => a.position - b.position);
  const programLessons = units.length > 0
    ? units.flatMap((unit) => unit.lessons)
    : lessons;
  const exercisesCount = programLessons.reduce(
    (total, lesson) => total + (lesson.exercises?.length ?? 0),
    0,
  );
  const totalExercisePoints = programLessons.reduce(
    (total, lesson) => total + (lesson.exercises?.reduce((sum, exercise) => sum + exercise.points, 0) ?? 0),
    0,
  );

  return (
    <section className="relative -m-4 flex flex-col gap-7 overflow-hidden rounded-[2rem] bg-gradient-to-br from-background via-primary/5 to-indigo-500/10 p-4 md:-m-6 md:p-6">
      <div className="pointer-events-none absolute -right-28 top-20 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-28 top-[520px] h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
      <Link
        to="/courses"
        className="relative inline-flex w-fit items-center gap-2 rounded-full border border-border/70 bg-background/80 px-4 py-2 text-sm font-semibold text-muted-foreground shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:text-foreground hover:shadow-md"
      >
        <ArrowLeft className="h-4 w-4" />
        До каталогу курсів
      </Link>

      <div className="relative overflow-hidden rounded-[2rem] border border-white/40 bg-card/85 shadow-2xl shadow-primary/10 backdrop-blur">
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-primary to-indigo-600 p-7 text-primary-foreground md:p-10">
          {course.image_url ? (
            <img
              src={course.image_url}
              alt={course.title}
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/55 via-blue-500/45 to-indigo-600/55" />
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/15 blur-sm" />
          <div className="absolute -bottom-24 left-16 h-72 w-72 rounded-full bg-cyan-300/15 blur-sm" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_360px] lg:items-end">
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Level {course.level}
                </span>
                <span className="rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur">
                  {course.study_goal}
                </span>
                <span className="rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur">
                  {course.is_premium ? "Premium" : "Free access"}
                </span>
                {course.categories?.map((category) => (
                  <span
                    key={category.id}
                    className="rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur"
                  >
                    {category.name}
                  </span>
                ))}
              </div>
              <div>
                <h1 className="max-w-4xl text-4xl font-black tracking-tight md:text-6xl">
                  {course.title}
                </h1>
                <p className="mt-5 max-w-3xl text-base leading-8 text-white/85 md:text-lg">
                  {course.description}
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-white/25 bg-white/15 p-5 shadow-2xl shadow-black/10 backdrop-blur-xl">
              <p className="text-sm text-white/75">Вартість курсу</p>
              <p className="mt-1 text-3xl font-bold">
                {course.price > 0 ? formatter.format(course.price) : "Безкоштовно"}
              </p>
              <button
                type="button"
                onClick={handleEnroll}
                disabled={enrollCourse.isPending || Boolean(enrollCourse.data)}
                className={`mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold shadow-lg transition hover:-translate-y-0.5 disabled:opacity-90 ${
                  enrollCourse.data
                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                    : "bg-white text-primary shadow-white/20 hover:bg-white/90"
                }`}
              >
                <CheckCircle2 className="h-5 w-5" />
                {enrollCourse.data ? "Ви записані на курс" : enrollCourse.isPending ? "Записуємо..." : "Записатися на курс"}
              </button>
              {enrollCourse.data ? (
                <p className="mt-3 text-center text-sm font-medium text-white">
                  {enrollCourse.data.message}
                </p>
              ) : null}
              {enrollCourse.error ? (
                <p className="mt-3 text-center text-sm font-medium text-white">
                  {enrollCourse.error.message}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<Clock className="h-5 w-5" />} label="Тривалість" value={`${course.estimated_hours} год.`} />
          <StatCard icon={<BookOpen className="h-5 w-5" />} label="Уроки" value={String(programLessons.length)} />
          <StatCard icon={<Layers3 className="h-5 w-5" />} label="Вправи" value={String(exercisesCount)} />
          <StatCard icon={<Sparkles className="h-5 w-5" />} label="XP за повний курс" value={String(totalExercisePoints)} />
        </div>
      </div>

      <section className="relative overflow-hidden rounded-[2rem] border border-border/70 bg-card/90 p-6 shadow-xl shadow-primary/5 backdrop-blur md:p-8">
        <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
              Результат навчання
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight md:text-4xl">Що ти отримаєш</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
              Конкретні навички, які ти забереш після проходження курсу: від базової комунікації до впевненого використання матеріалу на практиці.
            </p>
          </div>
          <div className="rounded-2xl border border-border/70 bg-background/80 px-5 py-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Формат навчання</p>
            <p className="mt-1 text-sm font-bold">Теорія → приклади → практика</p>
          </div>
        </div>
        {outcomes.length > 0 ? (
          <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {outcomes.map((outcome, outcomeIndex) => (
              <OutcomeCard
                key={outcome.id}
                index={outcomeIndex + 1}
                title={outcome.title}
                description={outcome.description}
              />
            ))}
          </div>
        ) : (
          <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <OutcomeCard index={1} title="Говорити впевненіше" description="Типові фрази для щоденних ситуацій." />
            <OutcomeCard index={2} title="Розуміти структуру" description="Базова логіка мови без зайвого перевантаження." />
            <OutcomeCard index={3} title="Закріпити практикою" description="Вправи після ключових навчальних блоків." />
            <OutcomeCard index={4} title="Бачити прогрес" description="XP та зрозумілий маршрут проходження." />
          </div>
        )}
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <BenefitCard text="Послідовний шлях від простого до складного." />
          <BenefitCard text="Практика після кожного важливого блоку." />
          <BenefitCard text="Матеріал одразу прив’язаний до реальних ситуацій." />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-5">
          <div className="rounded-[2rem] border border-border/70 bg-card/90 p-6 shadow-xl shadow-primary/5 backdrop-blur">
            <span className="w-fit rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-600">
              Навчальний маршрут
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight md:text-3xl">Програма курсу</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              Теми відкриваються послідовно: всередині видно заняття, матеріали та практичні вправи.
            </p>
          </div>

          {units.length > 0 ? (
            <div className="flex flex-col gap-4">
              {units.map((unit, index) => (
                <CourseUnitItem key={unit.id} unit={unit} index={index + 1} />
              ))}
            </div>
          ) : lessons.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
              Уроки для цього курсу ще не додані.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {lessons.map((lesson, index) => (
                <LessonItem key={lesson.id} lesson={lesson} index={index + 1} />
              ))}
            </div>
          )}
        </div>

        <aside className="h-fit overflow-hidden rounded-[2rem] border border-border/70 bg-card/90 shadow-xl shadow-primary/5 backdrop-blur lg:sticky lg:top-6">
          <div className="bg-gradient-to-br from-primary to-indigo-600 p-5 text-primary-foreground">
            <p className="text-sm text-white/75">Коротко про курс</p>
            <h3 className="mt-1 text-xl font-bold">Загальна інформація</h3>
            <p className="mt-4 text-3xl font-black">
              {course.price > 0 ? formatter.format(course.price) : "Безкоштовно"}
            </p>
          </div>
          <div className="p-5">
            <div className="flex flex-col gap-3">
              <InfoRow label="Рівень" value={`Level ${course.level}`} />
              <InfoRow label="Мета" value={course.study_goal} />
              <InfoRow label="Доступ" value={course.is_premium ? "Premium" : "Free access"} />
              <InfoRow label="Складність" value={`${course.difficulty_score}/10`} />
              <InfoRow label="Тривалість" value={`${course.estimated_hours} год.`} />
            </div>
            {course.categories && course.categories.length > 0 ? (
              <div className="mt-5 border-t border-border pt-5">
                <p className="text-sm font-semibold">Категорії</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {course.categories.map((category) => (
                    <span key={category.id} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                      {category.name}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </section>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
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

function BenefitCard({ text }: { text: string }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-border/70 bg-background/70 p-4 shadow-sm">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <CheckCircle2 className="h-4 w-4" />
      </div>
      <p className="text-sm font-semibold leading-6">{text}</p>
    </div>
  );
}

function OutcomeCard({ index, title, description }: { index: number; title: string; description?: string | null }) {
  return (
    <div className="group relative overflow-hidden rounded-3xl border border-border/70 bg-background/80 p-5 shadow-sm transition hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10">
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary/10 transition group-hover:scale-125" />
      <div className="relative flex h-full flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-indigo-600 text-sm font-black text-primary-foreground shadow-lg shadow-primary/20">
            {String(index).padStart(2, "0")}
          </div>
          <CheckCircle2 className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="text-base font-bold leading-6">{title}</h3>
          {description ? (
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-border/60 bg-muted/40 px-4 py-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-semibold">{value}</span>
    </div>
  );
}

function CourseUnitItem({ unit, index }: { unit: CourseUnitPreview; index: number }) {
  const unitLessons = [...unit.lessons].sort((a, b) => a.position - b.position);
  const exerciseCount = unitLessons.reduce(
    (total, lesson) => total + (lesson.exercises?.length ?? 0),
    0,
  );
  const unitPoints = unitLessons.reduce(
    (total, lesson) => total + (lesson.exercises?.reduce((sum, exercise) => sum + exercise.points, 0) ?? 0),
    0,
  );

  return (
    <details className="group overflow-hidden rounded-3xl border border-border/70 bg-card/95 shadow-xl shadow-primary/5 backdrop-blur" open={index === 1}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 transition hover:bg-muted/30">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-indigo-600 text-sm font-black text-primary-foreground shadow-lg shadow-primary/20">
            {String(index).padStart(2, "0")}
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-primary">Тема</p>
            <h3 className="mt-1 text-lg font-semibold">{unit.title}</h3>
            {unit.description ? (
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{unit.description}</p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-muted-foreground">
              <MediaBadge icon={<BookOpen className="h-3.5 w-3.5" />} text={`${unitLessons.length} занять`} />
              <MediaBadge icon={<Layers3 className="h-3.5 w-3.5" />} text={`${exerciseCount} завдань`} />
              <MediaBadge icon={<Sparkles className="h-3.5 w-3.5" />} text={`${unitPoints} XP`} tone="success" />
            </div>
          </div>
        </div>
        <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition group-open:rotate-180" />
      </summary>
      <div className="border-t border-border/70 bg-gradient-to-br from-muted/30 to-background/70 p-4">
        {unitLessons.length > 0 ? (
          <div className="relative ml-2 flex flex-col gap-4 border-l-2 border-dashed border-primary/25 pl-6">
            {unitLessons.map((lesson, lessonIndex) => (
              <LessonItem key={lesson.id} lesson={lesson} index={lessonIndex + 1} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
            У цій підтемі ще немає занять.
          </div>
        )}
      </div>
    </details>
  );
}

function LessonItem({ lesson, index }: { lesson: LessonPreview; index: number }) {
  const exercises = [...(lesson.exercises ?? [])].sort((a, b) => a.position - b.position);

  return (
    <article className="relative overflow-hidden rounded-[1.75rem] border border-border/70 bg-card/95 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
      <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-primary to-indigo-500" />
      <span className="absolute -left-[31px] top-7 h-3 w-3 rounded-full border-2 border-background bg-primary" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-indigo-500/10 text-sm font-black text-primary ring-1 ring-primary/10">
          {String(index).padStart(2, "0")}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-indigo-600">Заняття</p>
              <h3 className="mt-1 text-lg font-bold">{lesson.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {lesson.summary || lesson.objective}
              </p>
            </div>
            <span className="w-fit rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600">
              {lesson.xp_reward} XP
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-muted-foreground">
            {lesson.video_url ? <MediaBadge icon={<PlayCircle className="h-3.5 w-3.5" />} text="Video" /> : null}
            {lesson.audio_url ? <MediaBadge icon={<Headphones className="h-3.5 w-3.5" />} text="Audio" /> : null}
          </div>
          {exercises.length > 0 ? (
            <div className="mt-4 rounded-2xl border border-border/70 bg-background/70 p-2 shadow-inner">
              {exercises.map((exercise, exerciseIndex) => (
                <div key={exercise.id} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-background hover:shadow-sm">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background text-xs font-black text-primary ring-1 ring-border group-hover:bg-primary group-hover:text-primary-foreground">
                    {exerciseIndex + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{exercise.title}</p>
                    <p className="text-xs capitalize text-muted-foreground">{exercise.exercise_type.replaceAll("_", " ")}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-600">
                    {exercise.points} XP
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function MediaBadge({ icon, text, tone = "default" }: { icon: React.ReactNode; text: string; tone?: "default" | "success" }) {
  const className = tone === "success"
    ? "bg-emerald-500/10 text-emerald-600"
    : "bg-muted";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${className}`}>
      {icon}
      {text}
    </span>
  );
}

