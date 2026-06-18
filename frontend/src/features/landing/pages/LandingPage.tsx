import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  Sparkles,
  Award
} from "lucide-react";
import { useCoursesCatalog } from "@/features/courses/api";
import { CourseCard } from "@/features/courses/pages/CoursesListPage";

export function LandingPage() {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Fetch popular courses from catalog (limit to 4)
  const { data, isLoading } = useCoursesCatalog({
    page: 1,
    items_per_page: 4,
    sort_by: "popular",
  });
  const popularCourses = data?.data ?? [];

  return (
    <div className="flex flex-col items-center overflow-hidden bg-background">
      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-b from-indigo-50/60 via-background to-background py-20 dark:from-slate-900/30 lg:py-28 border-b border-slate-100 dark:border-slate-900">
        <div className="absolute top-1/4 left-1/4 -z-20 h-96 w-96 rounded-full bg-indigo-300 opacity-20 blur-3xl dark:bg-indigo-900/20" />
        <div className="absolute top-1/3 right-1/4 -z-20 h-96 w-96 rounded-full bg-violet-300 opacity-20 blur-3xl dark:bg-violet-900/20" />
        
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:16px_28px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

        <div className="container mx-auto px-4 max-w-6xl text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/50 px-4 py-1.5 text-xs sm:text-sm font-semibold text-indigo-700 backdrop-blur-sm dark:border-indigo-500/20 dark:bg-indigo-950/20 dark:text-indigo-400">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Платформа для вивчення іноземних мов</span>
          </div>
          
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl text-slate-900 dark:text-white leading-[1.15]">
            Вивчай мову структуровано <br />
            <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-indigo-400">
              та досягай результатів
            </span>
          </h1>
          
          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
            Обирайте курси для роботи, подорожей або хобі, проходьте інтерактивні уроки з вправами та отримуйте офіційні цифрові сертифікати після завершення.
          </p>
          
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-8 text-base font-bold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500 hover:shadow-indigo-600/35 hover:-translate-y-0.5"
            >
              Почати безкоштовно
            </Link>
            <Link
              to="/courses"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-card px-8 text-base font-semibold text-card-foreground shadow-sm transition-all hover:bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:hover:bg-slate-900"
            >
              Каталог курсів
            </Link>
          </div>
        </div>
      </section>

      {/* Popular Courses Section */}
      <section className="w-full bg-slate-50/50 py-16 lg:py-24 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-900">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-3.5 py-1.5 rounded-full">
                Курси
              </span>
              <h2 className="text-3xl font-black mt-4 tracking-tight sm:text-4xl text-slate-900 dark:text-white">Популярні напрямки</h2>
              <p className="mt-2 text-base text-slate-500 dark:text-slate-400">
                Оберіть курс, підготуйтеся до іспитів або покращіть розмовні навички.
              </p>
            </div>
            
            <Link
              to="/courses"
              className="group inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 shrink-0"
            >
              <span>Дивитись каталог</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-[380px] animate-pulse rounded-2xl border border-slate-200 bg-card shadow-sm dark:border-slate-800" />
              ))}
            </div>
          ) : popularCourses.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {popularCourses.map((course) => (
                <CourseCard key={course.id} course={course} isFavorited={false} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-200 py-16 text-center text-slate-450 dark:border-slate-800 max-w-md mx-auto">
              Курси ще не додані на сервер.
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="w-full py-16 lg:py-24 border-b border-slate-100 dark:border-slate-900">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="mb-16 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-3.5 py-1.5 rounded-full">
              Можливості
            </span>
            <h2 className="text-3xl font-black mt-4 tracking-tight sm:text-4xl text-slate-900 dark:text-white">
              Що пропонує Lingue Pro?
            </h2>
            <p className="mt-3 text-base text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Усе необхідне для комфортного та ефективного вивчення іноземних мов в одному місці.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <FeatureCard
              icon={<BookOpen className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />}
              title="Структуроване навчання"
              description="Кожен курс розбитий на логічні розділи, уроки та інтерактивні вправи для перевірки знань."
            />
            <FeatureCard
              icon={<Award className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />}
              title="Верифікація сертифікатів"
              description="Отримуйте цифрові сертифікати з унікальним кодом для підтвердження успішного закінчення курсів."
            />
            <FeatureCard
              icon={<ShieldCheck className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />}
              title="Pro підписка"
              description="Отримуйте доступ до спеціалізованих професійних курсів та розширеного контенту."
            />
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="w-full py-16 lg:py-24 bg-slate-50/30 dark:bg-slate-950/20">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="mb-14 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-3.5 py-1.5 rounded-full">
              FAQ
            </span>
            <h2 className="text-3xl font-black mt-4 tracking-tight sm:text-4xl text-slate-900 dark:text-white">
              Поширені запитання
            </h2>
            <p className="mt-3 text-base text-slate-500 dark:text-slate-400">
              Дізнайтеся більше про особливості роботи нашої платформи.
            </p>
          </div>

          <div className="space-y-3.5">
            {[
              {
                question: "Як працює система верифікації сертифікатів?",
                answer: "Після успішного проходження всіх уроків та вправ курсу генерується сертифікат з унікальним кодом. Будь-який користувач може перевірити справжність вашого сертифіката в нашому реєстрі за його ідентифікатором."
              },
              {
                question: "Що дає тариф Pro?",
                answer: "Підписка Pro відкриває доступ до ексклюзивних курсів для бізнесу та професійного розвитку, а також дозволяє завантажувати сертифікати про проходження навчання."
              },
              {
                question: "Які мови доступні на платформі?",
                answer: "На даний момент ми пропонуємо навчання з англійської, німецької та польської мов. Перелік регулярно розширюється."
              }
            ].map((faq, index) => {
              const isOpen = activeFaq === index;
              return (
                <div
                  key={index}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-card overflow-hidden transition"
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : index)}
                    className="w-full py-4 px-5 text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200 text-left flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-900/40 transition"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown className={`h-4.5 w-4.5 text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 border-t border-slate-50 dark:border-slate-900 animate-fade-in">
                      <p className="text-xs sm:text-sm text-slate-550 dark:text-slate-400 leading-relaxed font-medium">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center text-center p-6 rounded-2xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md hover:-translate-y-1 duration-300">
      <div className="mb-4 rounded-full bg-indigo-50 dark:bg-indigo-950/40 p-3.5 text-indigo-600 dark:text-indigo-400 shadow-sm">
        {icon}
      </div>
      <h3 className="mb-2 text-base sm:text-lg font-bold">{title}</h3>
      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">{description}</p>
    </div>
  );
}
