import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  Headphones,
  Languages,
  Layers3,
  Lock,
  Mic,
  PlayCircle,
  Square,
  Sparkles,
  Target,
  Trophy,
  Award,
  XCircle,
  Zap,
} from "lucide-react";

import { useCourse, useSubmitExerciseAttempt } from "@/features/courses/api";
import { useCourseCertificate } from "@/features/certificates/api";
import { useMyTierSubscription } from "@/features/tiers/api";
import type { ExercisePreview, LessonPreview } from "@/features/courses/types";

interface LearnTopic {
  id: string;
  title: string;
  description?: string | null;
  isLocked?: boolean;
  isCompleted?: boolean;
  lessons: LessonPreview[];
}

interface SpeechRecognitionEventResult {
  readonly transcript: string;
}

interface SpeechRecognitionEventLike {
  readonly results: ArrayLike<ArrayLike<SpeechRecognitionEventResult>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionConstructor {
  new(): SpeechRecognitionLike;
}

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export function CourseLearnPage() {
  const { id } = useParams<{ id: string }>();
  const { data: course, isLoading, error } = useCourse(id ?? "");
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [completedExerciseIds, setCompletedExerciseIds] = useState<Set<number>>(new Set());
  const [userTotalXp, setUserTotalXp] = useState(0);
  const submitExerciseAttempt = useSubmitExerciseAttempt(id ?? "");

  const topics = useMemo<LearnTopic[]>(() => {
    if (!course) {
      return [];
    }

    const sortedUnits = [...(course.units ?? [])].sort((a, b) => a.position - b.position);
    const sortedLessons = [...course.lessons].sort((a, b) => a.position - b.position);

    if (sortedUnits.length === 0) {
      return [
        {
          id: "course",
          title: "Програма курсу",
          description: "Усі заняття курсу в правильній послідовності.",
          lessons: sortedLessons.map((lesson) => ({
            ...lesson,
            exercises: lesson.exercises?.map((exercise) => ({
              ...exercise,
              is_completed: exercise.is_completed || completedExerciseIds.has(exercise.id),
            })),
          })),
        },
      ];
    }

    return sortedUnits.map((unit) => ({
      id: String(unit.id),
      title: unit.title,
      description: unit.description,
      isLocked: unit.is_locked,
      isCompleted: unit.is_completed,
      lessons: [...unit.lessons].sort((a, b) => a.position - b.position).map((lesson) => ({
        ...lesson,
        exercises: lesson.exercises?.map((exercise) => ({
          ...exercise,
          is_completed: exercise.is_completed || completedExerciseIds.has(exercise.id),
        })),
      })),
    }));
  }, [completedExerciseIds, course]);

  useEffect(() => {
    if (!course) {
      return;
    }

    const initialCompletedIds = new Set<number>();
    const allLessons = [...course.lessons, ...(course.units ?? []).flatMap((unit) => unit.lessons)];
    allLessons.forEach((lesson) => {
      lesson.exercises?.forEach((exercise) => {
        if (exercise.is_completed) {
          initialCompletedIds.add(exercise.id);
        }
      });
    });
    setCompletedExerciseIds(initialCompletedIds);
    setUserTotalXp(course.user_total_xp ?? 0);
  }, [course]);

  if (isLoading) {
    return (
      <section className="flex flex-col gap-6">
        <div className="h-10 w-44 animate-pulse rounded-xl bg-muted" />
        <div className="h-72 animate-pulse rounded-3xl bg-muted" />
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="h-96 animate-pulse rounded-3xl bg-muted" />
          <div className="h-80 animate-pulse rounded-3xl bg-muted" />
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
        <Link to="/enrollments" className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">
          Повернутися до моїх курсів
        </Link>
      </section>
    );
  }

  const programLessons = topics.flatMap((topic) => topic.lessons);
  const lockedLessonIds = new Set(topics.filter((topic) => topic.isLocked).flatMap((topic) => topic.lessons.map((lesson) => lesson.id)));
  const exercisesCount = programLessons.reduce((total, lesson) => total + (lesson.exercises?.length ?? 0), 0);
  const remainingExerciseXp = programLessons.reduce(
    (total, lesson) => total + (lesson.exercises?.reduce((sum, exercise) => sum + (exercise.is_completed ? 0 : exercise.points), 0) ?? 0),
    0,
  );
  const activeLesson = programLessons.find((lesson) => lesson.id === activeLessonId) ?? programLessons[0];
  const activeIndex = activeLesson ? programLessons.findIndex((lesson) => lesson.id === activeLesson.id) : -1;
  const previousLesson = activeIndex > 0 ? programLessons[activeIndex - 1] ?? null : null;
  const nextLessonCandidate = activeIndex >= 0 && activeIndex < programLessons.length - 1 ? programLessons[activeIndex + 1] ?? null : null;
  const nextLesson = nextLessonCandidate && !lockedLessonIds.has(nextLessonCandidate.id) ? nextLessonCandidate : null;
  const activeExercises = [...(activeLesson?.exercises ?? [])].sort((a, b) => a.position - b.position);
  const completedExercisesCountGlobal = programLessons.reduce(
    (total, lesson) => total + (lesson.exercises?.filter((e) => e.is_completed || completedExerciseIds.has(e.id)).length ?? 0),
    0
  );
  const progressPercent = exercisesCount > 0 ? Math.round((completedExercisesCountGlobal / exercisesCount) * 100) : 0;
  const isCourseCompleted = exercisesCount > 0 && completedExercisesCountGlobal === exercisesCount;
  const { data: certificate } = useCourseCertificate(isCourseCompleted ? course.id : undefined);

  return (
    <section className="relative -m-4 overflow-hidden rounded-[2rem] bg-gradient-to-br from-background via-primary/5 to-indigo-500/10 p-4 md:-m-6 md:p-6">
      <div className="pointer-events-none absolute -right-28 top-16 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-28 top-96 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

      <div className="relative flex flex-col gap-7">
        <Link
          to="/enrollments"
          className="inline-flex w-fit items-center gap-2 rounded-full border border-border/70 bg-background/80 px-4 py-2 text-sm font-semibold text-muted-foreground shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:text-foreground hover:shadow-md"
        >
          <ArrowLeft className="h-4 w-4" />
          До моїх курсів
        </Link>

        <div className="overflow-hidden rounded-[2rem] border border-white/40 bg-card/90 shadow-2xl shadow-primary/10 backdrop-blur">
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-primary to-indigo-600 p-7 text-primary-foreground md:p-10">
            {course.image_url ? <img src={course.image_url} alt={course.title} className="absolute inset-0 h-full w-full object-cover opacity-35" /> : null}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/60 via-blue-500/45 to-indigo-600/60" />
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/15 blur-sm" />
            <div className="relative grid gap-8 lg:grid-cols-[1fr_360px] lg:items-end">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Проходження курсу
                </span>
                <h1 className="mt-5 max-w-4xl text-4xl font-black tracking-tight md:text-6xl">{course.title}</h1>
                <p className="mt-5 max-w-3xl text-base leading-8 text-white/85 md:text-lg">
                  Починай із першої теми, проходь заняття по черзі, відкривай матеріали та закріплюй знання практичними завданнями.
                </p>
              </div>

              <div className="rounded-3xl border border-white/25 bg-white/15 p-5 shadow-2xl shadow-black/10 backdrop-blur-xl">
                <p className="text-sm text-white/75">Поточне заняття</p>
                <h2 className="mt-2 line-clamp-2 text-2xl font-black">{activeLesson?.title ?? "Заняття ще не додані"}</h2>
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-xs font-bold">
                    <span>Прогрес маршруту</span>
                    <span>{progressPercent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/20">
                    <div className="h-full rounded-full bg-white shadow-sm" style={{ width: `${progressPercent}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
            <MetricCard icon={<BookOpen className="h-5 w-5" />} label="Занять" value={String(programLessons.length)} />
            <MetricCard icon={<Layers3 className="h-5 w-5" />} label="Вправ" value={String(exercisesCount)} />
            <MetricCard icon={<Trophy className="h-5 w-5" />} label="Мій баланс" value={`${userTotalXp} XP`} />
            <MetricCard icon={<Sparkles className="h-5 w-5" />} label="Ще можна взяти" value={`${remainingExerciseXp} XP`} />
            <MetricCard icon={<Clock className="h-5 w-5" />} label="Тривалість" value={`${course.estimated_hours} год.`} />
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
          <aside className="h-fit rounded-[2rem] border border-border/70 bg-card/90 p-5 shadow-xl shadow-primary/5 backdrop-blur xl:sticky xl:top-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-primary">Навігація</p>
                <h2 className="mt-1 text-xl font-black">Теми курсу</h2>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{programLessons.length} занять</span>
            </div>
            <div className="mt-5 flex flex-col gap-4">
              {topics.map((topic, topicIndex) => (
                <TopicNavigator
                  key={topic.id}
                  topic={topic}
                  topicIndex={topicIndex}
                  activeLessonId={activeLesson?.id}
                  onSelectLesson={(lessonId) => {
                    if (!topic.isLocked) {
                      setActiveLessonId(lessonId);
                    }
                  }}
                />
              ))}
              <CertificateSidebarItem isCompleted={isCourseCompleted} certificate={certificate} />
            </div>
          </aside>

          <div className="flex flex-col gap-6">
            {activeLesson ? (
              <LessonPlayer
                lesson={activeLesson}
                lessonNumber={activeIndex + 1}
                totalLessons={programLessons.length}
                exercises={activeExercises}
                previousLesson={previousLesson}
                nextLesson={nextLesson}
                onSelectLesson={(lessonId) => {
                  if (!lockedLessonIds.has(lessonId)) {
                    setActiveLessonId(lessonId);
                  }
                }}
                onSubmitExerciseAttempt={(exerciseId: number, answer: string, isCorrectAnswer: boolean) => {
                  if (isCorrectAnswer) {
                    setCompletedExerciseIds((currentIds) => new Set(currentIds).add(exerciseId));
                  }
                  submitExerciseAttempt.mutate(
                    { exerciseId, answer },
                    {
                      onSuccess: (attempt) => {
                        setUserTotalXp(attempt.user_total_xp ?? userTotalXp);
                      },
                    },
                  );
                }}
              />
            ) : (
              <div className="rounded-[2rem] border border-dashed bg-card p-10 text-center">
                <h2 className="text-2xl font-black">У цьому курсі ще немає занять</h2>
                <p className="mt-2 text-sm text-muted-foreground">Коли викладач додасть заняття, вони зʼявляться тут.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function TopicNavigator({
  topic,
  topicIndex,
  activeLessonId,
  onSelectLesson,
}: {
  topic: LearnTopic;
  topicIndex: number;
  activeLessonId?: number;
  onSelectLesson: (lessonId: number) => void;
}) {
  return (
    <div className={`overflow-hidden rounded-3xl border border-border/70 bg-background/80 shadow-sm ${topic.isLocked ? "opacity-70" : ""}`}>
      <div className="border-b border-border/70 p-4">
        <div className="flex items-start gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-black shadow-lg ${topic.isLocked ? "bg-muted text-muted-foreground shadow-none" : "bg-gradient-to-br from-primary to-indigo-600 text-primary-foreground shadow-primary/20"}`}>
            {topic.isLocked ? <Lock className="h-4 w-4" /> : String(topicIndex + 1).padStart(2, "0")}
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-primary">{topic.isLocked ? "Закрито" : topic.isCompleted ? "Завершено" : "Тема"}</p>
            <h3 className="mt-1 text-sm font-black">{topic.title}</h3>
            {topic.isLocked ? <p className="mt-1 text-xs font-bold text-muted-foreground">Заверши всі завдання попереднього розділу, щоб відкрити цей.</p> : null}
            {topic.description ? <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{topic.description}</p> : null}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-1 p-2">
        {topic.lessons.map((lesson, lessonIndex) => {
          const isActive = lesson.id === activeLessonId;

          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => onSelectLesson(lesson.id)}
              disabled={topic.isLocked}
              className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${isActive
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                  : topic.isLocked
                    ? "cursor-not-allowed text-muted-foreground"
                    : "hover:bg-muted"
                }`}
            >
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${isActive ? "bg-white/20" : "bg-primary/10 text-primary"}`}>
                {lessonIndex + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{lesson.title}</span>
                <span className={`mt-0.5 block text-xs ${isActive ? "text-primary-foreground/75" : "text-muted-foreground"}`}>
                  {lesson.exercises?.filter((e) => e.is_completed).length ?? 0}/{lesson.exercises?.length ?? 0} завдань · {lesson.xp_reward} XP
                </span>
              </span>
              {topic.isLocked ? <Lock className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LessonPlayer({
  lesson,
  lessonNumber,
  totalLessons,
  exercises,
  previousLesson,
  nextLesson,
  onSelectLesson,
  onSubmitExerciseAttempt,
}: {
  lesson: LessonPreview;
  lessonNumber: number;
  totalLessons: number;
  exercises: ExercisePreview[];
  previousLesson: LessonPreview | null;
  nextLesson: LessonPreview | null;
  onSelectLesson: (lessonId: number) => void;
  onSubmitExerciseAttempt: (exerciseId: number, answer: string, isCorrectAnswer: boolean) => void;
}) {
  const [activeExerciseIndex, setActiveExerciseIndex] = useState<number | null>(null);
  const completedExercisesCount = exercises.filter((exercise) => exercise.is_completed).length;
  const remainingExercisesCount = exercises.length - completedExercisesCount;
  const remainingExerciseXp = exercises.reduce((total, exercise) => total + (exercise.is_completed ? 0 : exercise.points), 0);

  return (
    <article className="overflow-hidden rounded-[2rem] border border-border/70 bg-card/95 shadow-2xl shadow-primary/5 backdrop-blur">
      <div className="relative overflow-hidden border-b border-border/70 bg-gradient-to-br from-card via-card to-primary/5 p-6 md:p-8">
        <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-2xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
              <PlayCircle className="h-3.5 w-3.5" />
              Заняття {lessonNumber} з {totalLessons}
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight md:text-4xl">{lesson.title}</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground">{lesson.summary || lesson.objective}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:min-w-64">
            <MiniStat label="XP заняття" value={`${lesson.xp_reward}`} />
            <MiniStat label="Завдань" value={`${exercises.length}`} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 p-5 md:p-8 xl:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-5">
          <section className="overflow-hidden rounded-[2rem] border border-border/70 bg-background/70 shadow-xl shadow-primary/5">
            <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-primary to-indigo-600 p-6 text-primary-foreground md:p-7">
              <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-white/10 blur-sm" />
              <div className="absolute -bottom-20 left-10 h-44 w-44 rounded-full bg-cyan-300/10 blur-sm" />
              <div className="relative grid gap-5 lg:grid-cols-[1fr_230px] lg:items-end">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wide shadow-sm backdrop-blur">
                    <Brain className="h-3.5 w-3.5" />
                    Інтерактивний урок
                  </span>
                  <h3 className="mt-4 text-2xl font-black tracking-tight md:text-3xl">Зрозумій тему, а не просто прочитай текст</h3>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-white/80">
                    Спочатку подивись ключову ідею заняття, потім розбери правила й приклади. Після цього переходь до практики, щоб закріпити матеріал.
                  </p>
                </div>
                <div className="rounded-3xl border border-white/20 bg-white/15 p-4 backdrop-blur-xl">
                  <p className="text-xs font-bold uppercase tracking-wide text-white/70">Мета заняття</p>
                  <p className="mt-2 text-sm font-semibold leading-6">{lesson.objective || "Пройти матеріал і виконати практичні завдання."}</p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 border-b border-border/70 bg-card/80 p-4 md:grid-cols-3">
              <LearningStep icon={<Target className="h-4 w-4" />} title="1. Суть теми" text="Зрозумій головну ідею заняття." />
              <LearningStep icon={<BookOpen className="h-4 w-4" />} title="2. Пояснення" text="Прочитай правила та приклади." />
              <LearningStep icon={<Zap className="h-4 w-4" />} title="3. Практика" text="Закріпи знання завданнями." />
            </div>

            <div className="grid gap-4 p-5">
              {lesson.image_url ? <ImageLessonCard imageUrl={lesson.image_url} title={lesson.title} transcript={lesson.transcript} /> : null}
              {lesson.video_url ? <VideoLessonCard videoUrl={lesson.video_url} transcript={lesson.transcript} /> : null}
              {lesson.audio_url ? <AudioLessonCard audioUrl={lesson.audio_url} transcript={lesson.transcript} /> : null}
              {lesson.theory_text ? <ContentPanel icon={<FileText className="h-4 w-4" />} label="Крок 1" title="Теорія без перевантаження" text={lesson.theory_text} tone="primary" /> : null}
              {lesson.rules_text ? <ContentPanel icon={<CheckCircle2 className="h-4 w-4" />} label="Крок 2" title="Правила, які потрібно запамʼятати" text={lesson.rules_text} tone="success" /> : null}
              {lesson.examples_text ? <ContentPanel icon={<Sparkles className="h-4 w-4" />} label="Крок 3" title="Приклади використання" text={lesson.examples_text} tone="accent" /> : null}
              {!lesson.image_url && !lesson.video_url && !lesson.audio_url && !lesson.theory_text && !lesson.rules_text && !lesson.examples_text ? (
                <div className="rounded-3xl border border-dashed bg-card p-8 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <BookOpen className="h-6 w-6" />
                  </div>
                  <h4 className="mt-4 text-lg font-black">Матеріали скоро зʼявляться</h4>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                    Для цього заняття ще не додані теорія, правила або приклади. Коли контент буде додано, він відобразиться тут у форматі навчальних кроків.
                  </p>
                </div>
              ) : null}
            </div>
          </section>

          <section className="overflow-hidden rounded-[2rem] border border-border/70 bg-background/70 shadow-xl shadow-primary/5">
            <div className="border-b border-border/70 bg-gradient-to-r from-emerald-500/10 via-card to-primary/5 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-600">Практика після матеріалу</p>
                  <h3 className="text-2xl font-black">Перевір себе на завданнях</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Завдання допомагають не просто прочитати тему, а реально запамʼятати її через дію.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="w-fit rounded-full bg-emerald-500/10 px-4 py-2 text-sm font-black text-emerald-600">
                    Пройдено {completedExercisesCount}/{exercises.length}
                  </span>
                  <span className="w-fit rounded-full bg-primary/10 px-4 py-2 text-sm font-black text-primary">
                    Залишилось {remainingExercisesCount} · {remainingExerciseXp} XP
                  </span>
                </div>
              </div>
            </div>
            <div className="p-5">
              {exercises.length > 0 ? (
                <div className="grid gap-3">
                  {exercises.map((exercise, exerciseIndex) => (
                    <ExerciseCard key={exercise.id} exercise={exercise} index={exerciseIndex + 1} onStart={() => setActiveExerciseIndex(exerciseIndex)} />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
                  У цьому занятті поки немає практичних завдань.
                </div>
              )}
            </div>
          </section>

          {activeExerciseIndex !== null ? (
            <ExercisePracticePanel
              exercises={exercises}
              activeIndex={activeExerciseIndex}
              onChangeExercise={setActiveExerciseIndex}
              onClose={() => setActiveExerciseIndex(null)}
              onSubmitExerciseAttempt={onSubmitExerciseAttempt}
            />
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={!previousLesson}
              onClick={() => previousLesson && onSelectLesson(previousLesson.id)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-background px-5 text-sm font-bold transition hover:-translate-y-0.5 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Попереднє заняття
            </button>
            <button
              type="button"
              disabled={!nextLesson}
              onClick={() => nextLesson && onSelectLesson(nextLesson.id)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {nextLesson ? "Наступне заняття" : "Курс пройдено"}
              {nextLesson ? <ArrowRight className="h-4 w-4" /> : <Trophy className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <aside className="h-fit overflow-hidden rounded-3xl border border-border/70 bg-card shadow-xl shadow-primary/5 xl:sticky xl:top-6">
          <div className="bg-gradient-to-br from-primary to-indigo-600 p-5 text-primary-foreground">
            <p className="text-xs font-bold uppercase tracking-wide text-white/70">Навчальний маршрут</p>
            <h3 className="mt-1 text-xl font-black">Як проходити</h3>
            <p className="mt-3 text-sm leading-6 text-white/80">Рухайся по заняттях зверху вниз. Коли завершиш матеріал, переходь до практики.</p>
          </div>
          <div className="p-5">
            <div className="flex flex-col gap-3">
              <InfoCard title="1. Прочитай матеріал" text="Теорія, правила та приклади зібрані в одному місці." />
              <InfoCard title="2. Виконай завдання" text="Практика допомагає закріпити тему й отримати XP." />
              <InfoCard title="3. Переходь далі" text="Кнопка наступного заняття відкриє наступний крок курсу." />
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}

function ImageLessonCard({ imageUrl, title, transcript }: { imageUrl: string; title: string; transcript?: string | null }) {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-amber-500/20 bg-gradient-to-br from-amber-500/15 via-card to-primary/10 shadow-xl shadow-amber-500/10">
      <div className="grid gap-0 xl:grid-cols-[1fr_300px]">
        <div className="relative min-h-72 overflow-hidden bg-gradient-to-br from-muted via-background to-amber-500/10">
          <img src={imageUrl} alt={title} className="h-full max-h-[520px] min-h-72 w-full object-contain p-3" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 text-white">
            <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-black uppercase tracking-wide backdrop-blur">
              Image lesson
            </span>
            <h4 className="mt-3 text-2xl font-black tracking-tight">Розглянь зображення до заняття</h4>
          </div>
        </div>
        <div className="relative overflow-hidden p-5 md:p-6">
          <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-500/20 blur-2xl" />
          <div className="relative">
            <p className="text-xs font-black uppercase tracking-wide text-amber-600">Visual learning</p>
            <h4 className="mt-2 text-2xl font-black tracking-tight">Вчи через візуальний контекст</h4>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Уважно подивись на зображення, знайди ключові деталі та повʼяжи їх із теорією, правилами й прикладами нижче.
            </p>
            <div className="mt-5 rounded-2xl border border-border/70 bg-background/80 p-4 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Порада</p>
              <p className="mt-1 text-sm font-semibold">Опиши зображення своїми словами перед виконанням практики.</p>
            </div>
          </div>
        </div>
      </div>
      {transcript ? (
        <details className="border-t border-border/70 bg-background/70 p-5">
          <summary className="cursor-pointer text-sm font-black text-foreground">
            Показати опис зображення
          </summary>
          <div className="mt-4 rounded-2xl border border-border/70 bg-card p-4">
            {renderFormattedText(transcript)}
          </div>
        </details>
      ) : null}
    </div>
  );
}

function VideoLessonCard({ videoUrl, transcript }: { videoUrl: string; transcript?: string | null }) {
  const embedUrl = getVideoEmbedUrl(videoUrl);
  const isDirectVideo = isDirectVideoUrl(videoUrl);

  return (
    <div className="overflow-hidden rounded-[2rem] border border-indigo-500/20 bg-gradient-to-br from-slate-950 via-primary to-indigo-600 text-primary-foreground shadow-2xl shadow-primary/15">
      <div className="grid gap-0 xl:grid-cols-[1fr_320px]">
        <div className="relative bg-black">
          <div className="aspect-video w-full">
            {isDirectVideo ? (
              <video controls preload="metadata" src={videoUrl} className="h-full w-full object-cover">
                Your browser does not support the video element.
              </video>
            ) : (
              <iframe
                src={embedUrl}
                title="Video lesson"
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            )}
          </div>
        </div>
        <div className="relative overflow-hidden p-5 md:p-6">
          <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-white/10 blur-sm" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-black uppercase tracking-wide shadow-sm backdrop-blur">
              <PlayCircle className="h-3.5 w-3.5" />
              Video lesson
            </span>
            <h4 className="mt-4 text-2xl font-black tracking-tight">Подивись відео до заняття</h4>
            <p className="mt-3 text-sm leading-7 text-white/80">
              Переглянь пояснення, зверни увагу на приклади й після цього переходь до матеріалів та практичних завдань.
            </p>
            <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-wide text-white/65">Формат</p>
              <p className="mt-1 text-sm font-semibold">{isDirectVideo ? "Прямий відеофайл" : "Вбудоване відео"}</p>
            </div>
          </div>
        </div>
      </div>
      {transcript ? (
        <details className="border-t border-white/15 bg-black/15 p-5">
          <summary className="cursor-pointer text-sm font-black text-white">
            Показати transcript відео
          </summary>
          <div className="mt-4 rounded-2xl border border-white/15 bg-white/10 p-4">
            {renderFormattedText(transcript, "text-white/80")}
          </div>
        </details>
      ) : null}
    </div>
  );
}

function AudioLessonCard({ audioUrl, transcript }: { audioUrl: string; transcript?: string | null }) {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-br from-primary/15 via-card to-indigo-500/10 shadow-xl shadow-primary/10">
      <div className="relative overflow-hidden p-5 md:p-6">
        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/20 blur-2xl" />
        <div className="relative grid gap-5 lg:grid-cols-[1fr_220px] lg:items-center">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
              <Headphones className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wide text-primary">Audio lesson</p>
              <h4 className="mt-1 text-2xl font-black tracking-tight">Прослухай аудіо до заняття</h4>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                Увімкни запис, слухай уважно й після цього переходь до розбору матеріалу та практики.
              </p>
            </div>
          </div>
          <div className="rounded-3xl border border-border/70 bg-background/80 p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Player</span>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">Listening</span>
            </div>
            <audio controls preload="metadata" src={audioUrl} className="w-full">
              Your browser does not support the audio element.
            </audio>
          </div>
        </div>
      </div>
      {transcript ? (
        <details className="border-t border-border/70 bg-background/70 p-5">
          <summary className="cursor-pointer text-sm font-black text-foreground">
            Показати transcript аудіо
          </summary>
          <div className="mt-4 rounded-2xl border border-border/70 bg-card p-4">
            {renderFormattedText(transcript)}
          </div>
        </details>
      ) : null}
    </div>
  );
}

function isDirectVideoUrl(url: string) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

function getVideoEmbedUrl(url: string) {
  try {
    const parsedUrl = new URL(url);

    if (parsedUrl.hostname.includes("youtube.com")) {
      const videoId = parsedUrl.searchParams.get("v");
      if (videoId) return `https://www.youtube.com/embed/${videoId}`;
    }

    if (parsedUrl.hostname.includes("youtu.be")) {
      const videoId = parsedUrl.pathname.replace("/", "");
      if (videoId) return `https://www.youtube.com/embed/${videoId}`;
    }
  } catch {
    return url;
  }

  return url;
}

function parseInlineStyles(line: string) {
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|"[^"]+"|[“"][^”"]+[”"]|\([^)]+\))/g;
  const parts = line.split(regex);

  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-extrabold text-primary bg-primary/5 px-1.5 py-0.5 rounded">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <strong key={i} className="font-extrabold text-primary bg-primary/5 px-1.5 py-0.5 rounded">
          {part.slice(1, -1)}
        </strong>
      );
    }
    if (
      (part.startsWith('"') && part.endsWith('"')) ||
      (part.startsWith("“") && part.endsWith("”"))
    ) {
      return (
        <span
          key={i}
          className="mx-0.5 rounded-lg border border-slate-200/80 bg-slate-100 px-2 py-0.5 font-bold text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        >
          {part}
        </span>
      );
    }
    if (part.startsWith("(") && part.endsWith(")")) {
      return (
        <span key={i} className="ml-1 text-xs font-semibold italic text-muted-foreground/80 select-none">
          {part}
        </span>
      );
    }
    return part;
  });
}

function renderFormattedText(text: string, textColorClass = "text-muted-foreground") {
  if (!text) return null;

  const lines = text.split("\n");

  return (
    <div className="space-y-3">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={index} className="h-2" />;
        }

        const listMatch = trimmed.match(/^[-*]\s+(.*)/);
        if (listMatch) {
          return (
            <div key={index} className="flex items-start gap-2 pl-2">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <div className={`flex-1 text-sm leading-7 ${textColorClass}`}>
                {parseInlineStyles(listMatch[1] ?? "")}
              </div>
            </div>
          );
        }

        const dialogueMatch = trimmed.match(/^([^:\n]{1,15}):\s*(.*)$/);
        if (dialogueMatch) {
          const speaker = (dialogueMatch[1] ?? "").trim();
          const rest = (dialogueMatch[2] ?? "").trim();

          const isUser = speaker.toLowerCase() === "ви";
          const speakerClass = isUser
            ? "bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 border-indigo-500/20"
            : "bg-primary/10 text-primary border-primary/20";

          return (
            <div
              key={index}
              className="flex flex-col gap-1 rounded-2xl border border-border/40 bg-muted/20 p-3 shadow-sm transition hover:bg-muted/40 sm:flex-row sm:items-baseline sm:gap-3"
            >
              <span
                className={`inline-flex w-fit items-center rounded-xl border px-2.5 py-0.5 text-xs font-black uppercase tracking-wider select-none ${speakerClass}`}
              >
                {speaker}
              </span>
              <div className={`flex-1 text-sm leading-7 ${textColorClass}`}>
                {parseInlineStyles(rest)}
              </div>
            </div>
          );
        }

        return (
          <p key={index} className={`text-sm leading-7 ${textColorClass}`}>
            {parseInlineStyles(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

function ContentPanel({
  icon,
  label,
  title,
  text,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  title: string;
  text: string;
  tone: "primary" | "success" | "accent";
}) {
  const toneClass = {
    primary: "from-primary/10 to-indigo-500/5 text-primary",
    success: "from-emerald-500/10 to-primary/5 text-emerald-600",
    accent: "from-amber-500/10 to-primary/5 text-amber-600",
  }[tone];

  return (
    <div className={`group overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br ${toneClass} shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/5`}>
      <div className="flex items-start gap-4 bg-card/75 p-5 backdrop-blur">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-background text-current shadow-sm ring-1 ring-border">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black uppercase tracking-wide text-current">{label}</p>
          <h4 className="mt-1 text-lg font-black text-foreground">{title}</h4>
          <div className="mt-3">{renderFormattedText(text)}</div>
        </div>
      </div>
    </div>
  );
}

function LearningStep({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-background/80 p-4 shadow-sm">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</div>
      <div>
        <p className="text-sm font-black">{title}</p>
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

function ExerciseCard({ exercise, index, onStart }: { exercise: ExercisePreview; index: number; onStart: (exercise: ExercisePreview) => void }) {
  const isCompleted = Boolean(exercise.is_completed);
  const availableXp = isCompleted ? 0 : exercise.points;

  return (
    <div className={`group relative overflow-hidden rounded-3xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl ${isCompleted ? "border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-card to-card hover:border-emerald-500/50 hover:shadow-emerald-500/10" : "border-border/70 bg-card hover:border-primary/30 hover:shadow-primary/10"}`}>
      <div className={`pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full blur-2xl ${isCompleted ? "bg-emerald-500/20" : "bg-primary/10"}`} />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-black shadow-sm transition ${isCompleted ? "bg-emerald-500 text-white shadow-emerald-500/20" : "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground"}`}>
          {isCompleted ? <CheckCircle2 className="h-6 w-6" /> : index}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-black">{exercise.title}</p>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-black uppercase tracking-wide ${isCompleted ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>
              {isCompleted ? "Готово" : "Треба пройти"}
            </span>
          </div>
          <p className="mt-1 text-xs capitalize text-muted-foreground">{exercise.exercise_type.replaceAll("_", " ")}</p>
          {isCompleted ? (
            <p className="mt-1 text-xs font-semibold text-emerald-600">Ти вже відповів правильно, XP зараховано.</p>
          ) : (
            <p className="mt-1 text-xs font-semibold text-muted-foreground">Відповідай правильно, щоб забрати нагороду.</p>
          )}
        </div>
        <div className="flex items-center gap-3 sm:justify-end">
          <div className={`rounded-2xl px-3 py-2 text-center ${isCompleted ? "bg-muted text-muted-foreground" : "bg-emerald-500/10 text-emerald-600"}`}>
            <p className="text-[10px] font-black uppercase tracking-wide">{isCompleted ? "Залишилось" : "Нагорода"}</p>
            <p className="text-sm font-black">{availableXp} XP</p>
          </div>
          <button
            type="button"
            onClick={() => onStart(exercise)}
            className={`h-10 items-center justify-center rounded-xl px-3 text-xs font-bold transition sm:inline-flex ${isCompleted ? "border border-border bg-background text-foreground hover:bg-muted" : "bg-primary text-primary-foreground hover:bg-primary/90"}`}
          >
            {isCompleted ? "Повторити" : "Почати"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ExercisePracticePanel({
  exercises,
  activeIndex,
  onChangeExercise,
  onClose,
  onSubmitExerciseAttempt,
}: {
  exercises: ExercisePreview[];
  activeIndex: number;
  onChangeExercise: (index: number) => void;
  onClose: () => void;
  onSubmitExerciseAttempt: (exerciseId: number, answer: string, isCorrectAnswer: boolean) => void;
}) {
  const [answer, setAnswer] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [isChecked, setIsChecked] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [showCorrectAnswerAndExplanation, setShowCorrectAnswerAndExplanation] = useState(false);
  const { data: subscription } = useMyTierSubscription();
  const hasPro = subscription?.status === "active";
  const [recognizedSpeech, setRecognizedSpeech] = useState("");
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const speechRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const exercise = (exercises[activeIndex] ?? exercises[0]) as ExercisePreview;

  const isLastExercise = activeIndex >= exercises.length - 1;
  const options = parseExerciseOptions(exercise.options_json);
  const userAnswer = selectedOption || answer;
  const correctAnswer = exercise.correct_answer?.trim();
  const isSpeakingExercise = exercise.exercise_type.toLowerCase() === "speaking";
  const availableExerciseXp = exercise.is_completed ? 0 : exercise.points;
  const hasPracticeAnswer = isSpeakingExercise ? Boolean(recordedAudioUrl && recognizedSpeech.trim()) : Boolean(userAnswer.trim());
  const isCorrect = isSpeakingExercise
    ? Boolean(correctAnswer && normalizeAnswer(recognizedSpeech) === normalizeAnswer(correctAnswer))
    : Boolean(correctAnswer && normalizeAnswer(userAnswer) === normalizeAnswer(correctAnswer));

  useEffect(() => {
    setTimeLeft(exercise.time_limit_seconds ?? null);
  }, [exercise.id, exercise.time_limit_seconds]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || isChecked) return;

    const timerId = window.setInterval(() => {
      setTimeLeft((currentTime) => {
        if (currentTime === null) return null;
        return Math.max(currentTime - 1, 0);
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isChecked, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && !isChecked) {
      setIsChecked(true);
    }
  }, [isChecked, timeLeft]);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  const goToNextExercise = () => {
    setAnswer("");
    setSelectedOption("");
    setIsChecked(false);
    setTimeLeft(null);
    setRecordedAudioUrl(null);
    setRecognizedSpeech("");
    setRecordingError(null);
    setShowCorrectAnswerAndExplanation(false);
    onChangeExercise(activeIndex + 1);
  };

  const startRecording = async () => {
    try {
      setRecordingError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const SpeechRecognition = (window as WindowWithSpeechRecognition).SpeechRecognition ?? (window as WindowWithSpeechRecognition).webkitSpeechRecognition;
      recordingChunksRef.current = [];
      setRecognizedSpeech("");

      if (SpeechRecognition) {
        const speechRecognition = new SpeechRecognition();
        speechRecognition.lang = "en-US";
        speechRecognition.interimResults = false;
        speechRecognition.maxAlternatives = 1;
        speechRecognition.onresult = (event) => {
          const transcript = event.results[0]?.[0]?.transcript ?? "";
          setRecognizedSpeech(transcript);
        };
        speechRecognition.onerror = () => {
          setRecordingError("Не вдалося розпізнати голос. Спробуй записати ще раз чіткіше.");
        };
        speechRecognitionRef.current = speechRecognition;
        speechRecognition.start();
      } else {
        setRecordingError("Браузер не підтримує розпізнавання голосу. Спробуй Chrome або Edge.");
      }

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordingChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(recordingChunksRef.current, { type: "audio/webm" });
        setRecordedAudioUrl(URL.createObjectURL(audioBlob));
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordedAudioUrl(null);
    } catch {
      setRecordingError("Не вдалося отримати доступ до мікрофона. Перевір дозвіл у браузері.");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    speechRecognitionRef.current?.stop();
    setIsRecording(false);
  };

  const checkAnswer = () => {
    setIsChecked(true);
    onSubmitExerciseAttempt(exercise.id, isSpeakingExercise ? recognizedSpeech : userAnswer, isCorrect);
  };

  return (
    <section className="overflow-hidden rounded-[2rem] border border-primary/20 bg-card shadow-2xl shadow-primary/10">
      <div className="border-b border-border/70 bg-gradient-to-br from-primary/15 via-card to-emerald-500/10 p-5 md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-primary">Виконання завдання</p>
            <h3 className="mt-2 text-2xl font-black tracking-tight">{exercise.title}</h3>
            <p className="mt-2 text-sm capitalize text-muted-foreground">
              Завдання {activeIndex + 1} з {exercises.length} · {exercise.exercise_type.replaceAll("_", " ")} · {availableExerciseXp} XP
            </p>
          </div>
          <button type="button" onClick={onClose} className="w-fit rounded-2xl border border-border bg-background px-4 py-2 text-sm font-bold transition hover:bg-muted">
            Закрити
          </button>
        </div>
      </div>

      <div className="grid gap-5 p-5 md:p-6">
        <div className="rounded-3xl border border-primary/20 bg-primary/5 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-wide text-primary">Крок практики</p>
              <h4 className="mt-1 text-lg font-black">Подумай і вибери одну відповідь</h4>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Проходь завдання по черзі. Після підтвердження відповіді відкриється перехід до наступного завдання.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {timeLeft !== null ? (
                <div className={`rounded-2xl border px-4 py-3 text-sm font-black ${timeLeft <= 10 ? "border-red-500/30 bg-red-500/10 text-red-700" : "border-border/70 bg-background"}`}>
                  Час: {formatTimeLeft(timeLeft)}
                </div>
              ) : null}
              <div className="rounded-2xl border border-border/70 bg-background px-4 py-3 text-sm font-black">
                {activeIndex + 1}/{exercises.length} · {isChecked ? "Перевірено" : userAnswer.trim() ? "Відповідь обрано" : "Очікує відповіді"}
              </div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[2rem] border border-indigo-100 bg-gradient-to-br from-indigo-50/30 to-violet-50/30 p-6 shadow-sm dark:border-indigo-900/30 dark:from-indigo-950/10 dark:to-violet-950/5">
          <div className="absolute right-0 top-0 -z-10 h-32 w-32 rounded-full bg-indigo-500/10 blur-2xl" />

          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/15">
              <Languages className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 block mb-1">
                Переклад та практика
              </span>
              <p className="whitespace-pre-line text-xl font-extrabold leading-relaxed text-slate-800 dark:text-slate-100">
                {exercise.prompt}
              </p>
            </div>
          </div>
        </div>

        {exercise.image_url ? (
          <div className="rounded-3xl border border-amber-500/20 bg-amber-500/5 p-5">
            <div className="mb-4">
              <p className="text-xs font-black uppercase tracking-wide text-amber-600">Зображення до завдання</p>
              <h4 className="mt-1 text-lg font-black">Розглянь картинку перед відповіддю</h4>
            </div>
            <div className="flex min-h-64 items-center justify-center rounded-2xl border border-border/70 bg-background p-3">
              <img src={exercise.image_url} alt={exercise.title} className="max-h-[420px] w-full rounded-xl object-contain" />
            </div>
          </div>
        ) : null}

        {exercise.audio_url ? (
          <div className="rounded-3xl border border-primary/20 bg-primary/5 p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wide text-primary">Аудіо завдання</p>
                <h4 className="mt-1 text-lg font-black">Прослухай і введи відповідь</h4>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">Listening</span>
            </div>
            <audio controls preload="metadata" src={exercise.audio_url} className="w-full">
              Your browser does not support the audio element.
            </audio>
          </div>
        ) : null}

        {exercise.video_url ? (
          <div className="overflow-hidden rounded-3xl border border-border/70 bg-black">
            <video controls preload="metadata" src={exercise.video_url} className="aspect-video w-full" />
          </div>
        ) : null}

        {isSpeakingExercise ? (
          <div className="rounded-3xl border border-rose-500/20 bg-rose-500/5 p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-wide text-rose-600">Speaking practice</p>
                <h4 className="mt-1 text-lg font-black">Запиши свою вимову</h4>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Натисни запис, вимови фразу вголос, потім зупини запис і прослухай себе перед підтвердженням.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    disabled={isChecked || timeLeft === 0}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-rose-600 px-4 text-sm font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Mic className="h-4 w-4" />
                    Почати запис
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-sm font-bold text-white transition hover:bg-red-700"
                  >
                    <Square className="h-4 w-4" />
                    Зупинити
                  </button>
                )}
              </div>
            </div>

            {recordingError ? (
              <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold text-red-700">
                {recordingError}
              </div>
            ) : null}

            {recordedAudioUrl ? (
              <div className="mt-4 rounded-2xl border border-border/70 bg-background p-4">
                <p className="mb-3 text-xs font-black uppercase tracking-wide text-muted-foreground">Твій запис</p>
                <audio controls src={recordedAudioUrl} className="w-full">
                  Your browser does not support the audio element.
                </audio>
                <div className="mt-4 rounded-2xl bg-muted/50 p-4">
                  <p className="text-xs font-black uppercase tracking-wide text-muted-foreground">Розпізнаний текст</p>
                  <p className="mt-2 text-sm font-bold">{recognizedSpeech || "Поки не вдалося розпізнати текст. Спробуй записати чіткіше."}</p>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {options.length > 0 ? (
          <div className="grid gap-3">
            {options.map((option, optionIndex) => (
              <button
                key={option}
                type="button"
                disabled={isChecked || timeLeft === 0}
                onClick={() => setSelectedOption(option)}
                className={`relative overflow-hidden rounded-2xl border p-4 pl-5 text-left text-sm font-bold transition ${selectedOption === option
                    ? isChecked
                      ? isCorrect
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-800 shadow-lg shadow-emerald-500/10"
                        : "border-red-500 bg-red-500/10 text-red-800 shadow-lg shadow-red-500/10"
                      : "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                    : isChecked
                      ? "cursor-not-allowed border-border bg-muted/40 text-muted-foreground opacity-70"
                      : "border-border bg-background hover:bg-muted"
                  }`}
              >
                {isChecked && selectedOption === option ? (
                  <span className={`absolute inset-y-0 left-0 w-1.5 ${isCorrect ? "bg-emerald-500" : "bg-red-500"}`} />
                ) : null}
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black ${selectedOption === option ? "bg-white/20 text-current" : "bg-primary/10 text-primary"
                      }`}
                  >
                    {String.fromCharCode(65 + optionIndex)}
                  </span>
                  <span>{option}</span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-3xl">
            {isChecked ? <span className={`absolute inset-y-0 left-0 z-10 w-1.5 ${isCorrect ? "bg-emerald-500" : "bg-red-500"}`} /> : null}
            <textarea
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              disabled={isChecked || timeLeft === 0}
              rows={4}
              placeholder="Введи відповідь тут..."
              className="w-full rounded-3xl border border-border bg-background p-4 pl-5 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
        )}

        <button
          type="button"
          onClick={checkAnswer}
          disabled={!hasPracticeAnswer || isChecked || timeLeft === 0}
          className="inline-flex h-12 w-fit items-center justify-center rounded-2xl bg-primary px-6 text-sm font-black text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isChecked ? "Відповідь перевірено" : "Підтвердити відповідь"}
        </button>

        {isChecked ? (
          <div className="overflow-hidden rounded-3xl border border-border/70 bg-background shadow-sm">
            <div className={`flex flex-col gap-3 border-b border-border/70 p-5 sm:flex-row sm:items-center sm:justify-between ${isCorrect ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
              <div className="flex items-center gap-3">
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-white ${isCorrect ? "bg-emerald-500" : "bg-red-500"}`}>
                  {isCorrect ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                </div>
                <div>
                  <p className={`text-xs font-black uppercase tracking-wide ${isCorrect ? "text-emerald-700" : "text-red-700"}`}>
                    {isCorrect ? "Тест пройдено" : "Потрібно повторити"}
                  </p>
                  <h4 className="mt-1 text-lg font-black text-foreground">
                    {timeLeft === 0 && !userAnswer.trim() ? "Час вийшов" : correctAnswer ? (isCorrect ? "Відповідь правильна" : "Відповідь неправильна") : "Відповідь прийнято"}
                  </h4>
                </div>
              </div>
              <span className={`w-fit rounded-full px-3 py-1 text-xs font-black ${isCorrect ? "bg-emerald-500 text-white" : "bg-red-500 text-white"}`}>
                {isCorrect ? `+${availableExerciseXp} XP` : "0 XP"}
              </span>
            </div>

            <div className={`grid gap-4 p-5 ${hasPro && (isCorrect || showCorrectAnswerAndExplanation) && correctAnswer ? "md:grid-cols-2" : "grid-cols-1"}`}>
              <div className="rounded-2xl border border-border/70 bg-card p-4">
                <p className="text-xs font-black uppercase tracking-wide text-muted-foreground">Твоя відповідь</p>
                <p className="mt-2 text-sm font-bold">{isSpeakingExercise ? recognizedSpeech || "Мову не розпізнано" : userAnswer || "Відповідь не обрано"}</p>
              </div>
              {hasPro && (isCorrect || showCorrectAnswerAndExplanation) && correctAnswer ? (
                <div className="rounded-2xl border border-border/70 bg-card p-4">
                  <p className="text-xs font-black uppercase tracking-wide text-muted-foreground">Правильна відповідь</p>
                  <p className="mt-2 text-sm font-bold text-emerald-700">{correctAnswer}</p>
                </div>
              ) : null}
            </div>

            {hasPro && (isCorrect || showCorrectAnswerAndExplanation) && exercise.explanation ? (
              <div className="border-t border-border/70 bg-muted/30 p-5">
                <p className="text-xs font-black uppercase tracking-wide text-primary">Пояснення</p>
                <div className="mt-3">{renderFormattedText(exercise.explanation, "font-medium text-muted-foreground")}</div>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 border-t border-border/70 p-5 sm:flex-row">
              {hasPro && !isCorrect && !showCorrectAnswerAndExplanation ? (
                <button
                  type="button"
                  onClick={() => setShowCorrectAnswerAndExplanation(true)}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-amber-500 px-5 text-sm font-bold text-white transition hover:bg-amber-600"
                >
                  Показати правильну відповідь
                </button>
              ) : null}
              {!isCorrect ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsChecked(false);
                    setAnswer("");
                    setSelectedOption("");
                    setRecordedAudioUrl(null);
                    setRecognizedSpeech("");
                    setRecordingError(null);
                    setShowCorrectAnswerAndExplanation(false);
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-2xl border border-border bg-background px-5 text-sm font-bold transition hover:bg-muted"
                >
                  Спробувати ще раз
                </button>
              ) : null}
              <button
                type="button"
                onClick={isLastExercise ? onClose : goToNextExercise}
                className="inline-flex h-11 items-center justify-center rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
              >
                {isLastExercise ? "Завершити практику" : "Наступне завдання"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function formatTimeLeft(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function normalizeAnswer(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"]/g, "")
    .replace(/\s+/g, " ");
}

function parseExerciseOptions(optionsJson?: string | null): string[] {
  if (!optionsJson) return [];

  try {
    const parsed = JSON.parse(optionsJson);
    const normalizedParsed = typeof parsed === "string" ? JSON.parse(parsed) : parsed;
    if (Array.isArray(normalizedParsed)) return normalizedParsed.map(String);
    if (Array.isArray(normalizedParsed.options)) return normalizedParsed.options.map(String);
  } catch {
    const cleanedOptionsJson = optionsJson.replace(/\\"/g, '"').trim();
    try {
      const parsedCleaned = JSON.parse(cleanedOptionsJson);
      if (Array.isArray(parsedCleaned)) return parsedCleaned.map(String);
      if (Array.isArray(parsedCleaned.options)) return parsedCleaned.options.map(String);
    } catch {
      return cleanedOptionsJson.split("\n").map((option) => option.trim()).filter(Boolean);
    }
  }

  return [];
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-background/80 p-4 shadow-sm">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-black">{value}</p>
    </div>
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

function InfoCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
      <p className="text-sm font-bold">{title}</p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{text}</p>
    </div>
  );
}

function CertificateSidebarItem({ isCompleted, certificate }: { isCompleted: boolean; certificate: any }) {
  return (
    <div className={`overflow-hidden rounded-3xl border p-4 shadow-sm transition duration-300 ${isCompleted ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/15" : "border-border/70 bg-background/80"}`}>
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-black shadow-lg ${isCompleted ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/20" : "bg-muted text-muted-foreground shadow-none"}`}>
          {isCompleted ? <Trophy className="h-4 w-4 animate-bounce" /> : <Lock className="h-4 w-4" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-primary">Фінал курсу</p>
          <h3 className="mt-1 text-sm font-black flex items-center gap-1.5 text-foreground">
            Сертифікат про завершення
          </h3>

          {isCompleted ? (
            <div className="mt-2.5">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium leading-relaxed">
                Вітаємо! Ви повністю завершили курс та успішно виконали всі завдання.
              </p>
              {certificate ? (
                <Link
                  to={`/certificates/verify/${certificate.certificate_code}`}
                  className="mt-2.5 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 text-xs font-bold text-white shadow-md hover:shadow-lg transition hover:-translate-y-0.5"
                >
                  <Award className="h-3.5 w-3.5" />
                  Отримати сертифікат
                </Link>
              ) : (
                <button
                  disabled
                  className="mt-2.5 inline-flex h-9 items-center justify-center rounded-xl bg-emerald-500/40 px-4 text-xs font-bold text-white cursor-not-allowed"
                >
                  Генерація бланку...
                </button>
              )}
            </div>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground leading-normal">
              Виконайте всі практичні вправи курсу на 100%, щоб розблокувати та отримати свій іменний сертифікат.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

