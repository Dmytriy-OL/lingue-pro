import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Headphones,
  Layers3,
  PlayCircle,
  Sparkles,
} from "lucide-react";

import { useCourse, useEnrollCourse } from "@/features/courses/api";
import type { LessonPreview } from "@/features/courses/types";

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
  const exercisesCount = lessons.reduce(
    (total, lesson) => total + (lesson.exercises?.length ?? 0),
    0,
  );

  return (
    <section className="flex flex-col gap-6">
      <Link
        to="/courses"
        className="inline-flex w-fit items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        До каталогу курсів
      </Link>

      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="relative overflow-hidden bg-gradient-to-br from-primary via-blue-500 to-indigo-600 p-8 text-primary-foreground md:p-10">
          <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-white/15" />
          <div className="absolute -bottom-24 left-16 h-64 w-64 rounded-full bg-white/10" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_320px] lg:items-end">
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Level {course.level}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                  {course.study_goal}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                  {course.is_premium ? "Premium" : "Free access"}
                </span>
              </div>
              <div>
                <h1 className="max-w-3xl text-3xl font-bold tracking-tight md:text-5xl">
                  {course.title}
                </h1>
                <p className="mt-4 max-w-3xl text-sm leading-7 text-white/85 md:text-base">
                  {course.description}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/15 p-5 backdrop-blur">
              <p className="text-sm text-white/75">Вартість курсу</p>
              <p className="mt-1 text-3xl font-bold">
                {course.price > 0 ? formatter.format(course.price) : "Безкоштовно"}
              </p>
              <button
                type="button"
                onClick={handleEnroll}
                disabled={enrollCourse.isPending}
                className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-primary transition hover:bg-white/90 disabled:opacity-70"
              >
                <CheckCircle2 className="h-5 w-5" />
                {enrollCourse.isPending ? "Записуємо..." : "Записатися на курс"}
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

        <div className="grid gap-4 border-b border-border p-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<Clock className="h-5 w-5" />} label="Тривалість" value={`${course.estimated_hours} год.`} />
          <StatCard icon={<BookOpen className="h-5 w-5" />} label="Уроки" value={String(lessons.length)} />
          <StatCard icon={<Layers3 className="h-5 w-5" />} label="Вправи" value={String(exercisesCount)} />
          <StatCard icon={<Sparkles className="h-5 w-5" />} label="Формат" value="Online" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Програма курсу</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ознайомся з уроками, які входять до цього курсу.
            </p>
          </div>

          {lessons.length === 0 ? (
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

        <aside className="h-fit rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h3 className="text-lg font-semibold">Що ти отримаєш</h3>
          <ul className="mt-4 flex flex-col gap-3 text-sm text-muted-foreground">
            <Benefit text="Структурований шлях навчання за рівнем курсу." />
            <Benefit text="Теоретичні уроки з прикладами та навчальними матеріалами." />
            <Benefit text="Практичні вправи для закріплення знань." />
            <Benefit text="Можливість відстежувати прогрес проходження." />
          </ul>
        </aside>
      </div>
    </section>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-muted/50 p-4">
      <div className="rounded-xl bg-background p-2 text-primary shadow-sm">{icon}</div>
      <div>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold">{value}</p>
      </div>
    </div>
  );
}

function LessonItem({ lesson, index }: { lesson: LessonPreview; index: number }) {
  const exerciseCount = lesson.exercises?.length ?? 0;

  return (
    <article className="rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-primary/40">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-sm font-bold text-primary">
          {index}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold">{lesson.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {lesson.summary || lesson.objective}
              </p>
            </div>
            <span className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {lesson.xp_reward} XP
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-muted-foreground">
            {lesson.video_url ? <MediaBadge icon={<PlayCircle className="h-3.5 w-3.5" />} text="Video" /> : null}
            {lesson.audio_url ? <MediaBadge icon={<Headphones className="h-3.5 w-3.5" />} text="Audio" /> : null}
            <MediaBadge icon={<Layers3 className="h-3.5 w-3.5" />} text={`${exerciseCount} exercises`} />
          </div>
        </div>
      </div>
    </article>
  );
}

function MediaBadge({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1">
      {icon}
      {text}
    </span>
  );
}

function Benefit({ text }: { text: string }) {
  return (
    <li className="flex gap-3">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <span>{text}</span>
    </li>
  );
}
