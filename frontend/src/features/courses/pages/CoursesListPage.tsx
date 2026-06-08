import { Link, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Filter,
  GraduationCap,
  Lock,
  RotateCcw,
  Search,
  SearchX,
  Sparkles,
  Heart,
} from "lucide-react";

import { PageHeader } from "@/shared/components/PageHeader";
import { useCourseCategories, useCoursesCatalog, useMyFavorites, useAddFavorite, useRemoveFavorite } from "@/features/courses/api";
import type { Course, CourseCatalogParams } from "@/features/courses/types";
import { useAuth } from "@/features/auth/hooks/useAuth";

const formatter = new Intl.NumberFormat("uk-UA", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const LEVEL_OPTIONS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const STUDY_GOAL_OPTIONS = [
  { value: "work", label: "Work" },
  { value: "travel", label: "Travel" },
  { value: "exams", label: "Exams" },
  { value: "hobby", label: "Hobby" },
];

const SORT_OPTIONS: { value: NonNullable<CourseCatalogParams["sort_by"]>; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Popular" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

export function CoursesListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlLanguageId = searchParams.get("languageId");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [level, setLevel] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [studyGoal, setStudyGoal] = useState("");
  const [access, setAccess] = useState("");
  const [sortBy, setSortBy] = useState<NonNullable<CourseCatalogParams["sort_by"]>>("newest");
  const [languageId, setLanguageId] = useState(urlLanguageId ?? "");

  useEffect(() => {
    setLanguageId(urlLanguageId ?? "");
  }, [urlLanguageId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => window.clearTimeout(timeoutId);
  }, [search]);

  const params = useMemo<CourseCatalogParams>(() => {
    const nextParams: CourseCatalogParams = {
      page: 1,
      items_per_page: 24,
      sort_by: sortBy,
    };

    if (debouncedSearch) nextParams.title_contains = debouncedSearch;
    if (categoryId) nextParams.category_id = Number(categoryId);
    if (level) nextParams.level = level;
    if (studyGoal) nextParams.study_goal = studyGoal;
    if (access === "free") nextParams.is_premium = false;
    if (access === "premium") nextParams.is_premium = true;
    if (languageId) nextParams.language_id = Number(languageId);

    return nextParams;
  }, [access, categoryId, debouncedSearch, level, sortBy, studyGoal, languageId]);

  const { data, isLoading, isFetching, error } = useCoursesCatalog(params);
  const { data: categories = [] } = useCourseCategories();

  const { isAuthenticated } = useAuth();
  const { data: favoritesData } = useMyFavorites(
    { page: 1, items_per_page: 100 },
    { enabled: isAuthenticated }
  );

  const favoriteCourseIds = useMemo(() => {
    return new Set(favoritesData?.data?.map((fav) => fav.course_id) ?? []);
  }, [favoritesData]);

  const courses = data?.data ?? [];
  const hasActiveFilters = Boolean(search || categoryId || level || studyGoal || access || languageId || sortBy !== "newest");

  const resetFilters = () => {
    setSearch("");
    setCategoryId("");
    setLevel("");
    setStudyGoal("");
    setAccess("");
    setSortBy("newest");
    setLanguageId("");
    setSearchParams({}, { replace: true });
  };

  const clearLanguageFilter = () => {
    setLanguageId("");
    const newParams = new URLSearchParams(searchParams);
    newParams.delete("languageId");
    setSearchParams(newParams, { replace: true });
  };

  return (
    <section className="flex flex-col gap-8">
      <PageHeader
        title="Course catalog"
        description="Оберіть курс, перегляньте програму навчання та запишіться у кілька кліків."
      />

      <div className="overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/15 via-card to-background p-6 shadow-sm md:p-8">
        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr] lg:items-center">
          <div className="flex flex-col gap-4">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Lingue Pro learning path
            </span>
            <div>
              <h2 className="max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">
                Навчайся мовам структуровано, красиво й практично
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground md:text-base">
                Кожен курс містить уроки, теорію, аудіо/відео матеріали та вправи для
                закріплення знань.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <HeroMetric label="Courses" value={String(data?.total_count ?? courses.length)} />
            <HeroMetric label="Levels" value="A1-C2" />
            <HeroMetric label="Format" value="Online" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-primary/10 p-2 text-primary">
              <Filter className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-semibold">Фільтри курсів</h3>
              <p className="text-xs text-muted-foreground">
                Пошук за назвою, рівнем, ціллю навчання і типом доступу.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasActiveFilters}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-muted-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Очистити
          </button>
        </div>

        <div className="grid gap-3 lg:grid-cols-[1.3fr_0.8fr_0.8fr_0.9fr_0.9fr_1fr]">
          <label className="relative flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Пошук</span>
            <Search className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Наприклад: English, German..."
              className="h-11 rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <FilterSelect label="Категорія" value={categoryId} onChange={setCategoryId}>
            <option value="">Усі категорії</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect label="Рівень" value={level} onChange={setLevel}>
            <option value="">Усі рівні</option>
            {LEVEL_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect label="Ціль" value={studyGoal} onChange={setStudyGoal}>
            <option value="">Усі цілі</option>
            {STUDY_GOAL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect label="Доступ" value={access} onChange={setAccess}>
            <option value="">Усі курси</option>
            <option value="free">Безкоштовні</option>
            <option value="premium">Premium</option>
          </FilterSelect>

          <FilterSelect
            label="Сортування"
            value={sortBy}
            onChange={(value) => setSortBy(value as NonNullable<CourseCatalogParams["sort_by"]>)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FilterSelect>
        </div>

        {languageId && (
          <div className="mt-4 flex items-center gap-2 border-t border-border/50 pt-3">
            <span className="text-xs font-semibold text-muted-foreground">Активна мова:</span>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-all duration-200 ${languageId === "1"
                ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                : languageId === "3"
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-rose-50 border-rose-200 text-rose-700"
              }`}>
              {languageId === "1" ? "Англійська 🇬🇧" : languageId === "3" ? "Німецька 🇩🇪" : "Польська 🇵🇱"}
              <button
                type="button"
                onClick={clearLanguageFilter}
                className="ml-1 rounded-full p-0.5 hover:bg-black/5 text-muted-foreground hover:text-foreground transition-colors"
                title="Скинути фільтр мови"
              >
                <span className="text-[10px] font-bold">✕</span>
              </button>
            </span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Знайдено курсів: <strong className="text-foreground">{data?.total_count ?? 0}</strong>
          </span>
          {isFetching && !isLoading ? <span>Оновлюю список...</span> : null}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-72 animate-pulse rounded-2xl border bg-muted/40" />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          title="Не вдалося завантажити курси"
          description={error.message}
        />
      ) : courses.length === 0 ? (
        <EmptyState
          title="Поки немає опублікованих курсів"
          description={hasActiveFilters ? "Спробуй змінити або очистити фільтри." : "Перевір, чи в адмінці курс має статус PUBLISHED."}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              isFavorited={favoriteCourseIds.has(course.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function CourseCard({ course, isFavorited }: { course: Course; isFavorited: boolean }) {
  const { isAuthenticated } = useAuth();
  const { mutate: addFavorite, isPending: isAdding } = useAddFavorite();
  const { mutate: removeFavorite, isPending: isRemoving } = useRemoveFavorite();
  const isFavoritePending = isAdding || isRemoving;

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      alert("Потрібно авторизуватися, щоб додавати курси в улюблені");
      return;
    }
    if (isFavorited) {
      removeFavorite(course.id);
    } else {
      addFavorite(course.id);
    }
  };

  const accessLabel = course.is_premium ? "Pro course" : "Free access";
  const priceLabel = course.is_premium ? "Доступно з Pro" : course.price > 0 ? formatter.format(course.price) : "Безкоштовно";

  return (
    <article className="group flex min-h-[300px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl">
      <div className={`relative h-36 overflow-hidden p-5 text-primary-foreground ${course.is_premium ? "bg-gradient-to-br from-amber-500 via-orange-500 to-indigo-700" : "bg-gradient-to-br from-primary via-blue-500 to-indigo-600"}`}>
        {course.image_url ? (
          <img
            src={course.image_url}
            alt={course.title}
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : null}
        <div className={`absolute inset-0 ${course.is_premium ? "bg-gradient-to-br from-slate-950/55 via-amber-700/40 to-indigo-900/55" : "bg-gradient-to-br from-slate-950/45 via-primary/30 to-indigo-700/45"}`} />
        <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15" />
        <div className="absolute -bottom-12 left-8 h-28 w-28 rounded-full bg-white/10" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              {course.level}
            </span>
            <button
              type="button"
              onClick={handleFavoriteClick}
              disabled={isFavoritePending}
              className="rounded-full bg-white/15 p-2 backdrop-blur transition hover:bg-white/25 active:scale-95 disabled:opacity-50"
              title={isFavorited ? "Видалити з улюблених" : "Додати в улюблені"}
            >
              <Heart className={`h-4.5 w-4.5 transition-all ${isFavorited ? "fill-rose-500 text-rose-500" : "text-white hover:scale-110"}`} />
            </button>
          </div>
        </div>
        {course.is_premium ? (
          <div className="relative mt-7 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-bold backdrop-blur">
            <Lock className="h-3.5 w-3.5" />
            Потрібен Pro для запису
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {course.is_premium ? (
              <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700">
                {accessLabel}
              </span>
            ) : (
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600">
                {accessLabel}
              </span>
            )}
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {course.study_goal}
            </span>
            {course.categories?.slice(0, 2).map((category) => (
              <span
                key={category.id}
                className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
              >
                {category.name}
              </span>
            ))}
          </div>
          <h3 className="line-clamp-2 text-xl font-semibold tracking-tight">
            {course.title}
          </h3>
          <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
            {course.description}
          </p>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-3 text-sm">
          <InfoPill icon={<Clock className="h-4 w-4" />} label={`${course.estimated_hours} год.`} />
          <InfoPill
            icon={<BookOpen className="h-4 w-4" />}
            label={priceLabel}
          />
        </div>

        {course.is_premium ? (
          <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs font-medium leading-5 text-amber-700">
            Курс можна переглянути, але запис доступний тільки користувачам з Pro тарифом.
          </p>
        ) : null}

        <Link
          to={`/courses/${course.id}`}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Переглянути курс
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}

function InfoPill({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-muted/60 px-3 py-2 text-muted-foreground">
      {icon}
      <span className="font-medium">{label}</span>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
      >
        {children}
      </select>
    </label>
  );
}

function HeroMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-background/70 p-4 text-center shadow-sm backdrop-blur">
      <p className="text-2xl font-bold tracking-tight">{value}</p>
      <p className="mt-1 text-xs font-medium text-muted-foreground">{label}</p>
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-8 text-center">
      <div className="mb-4 rounded-2xl bg-muted p-4 text-muted-foreground">
        <SearchX className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {description}
      </p>
    </div>
  );
}
