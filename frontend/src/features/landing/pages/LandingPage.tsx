import { Link } from "react-router-dom";
import { BookOpen, Globe, MessageCircle, Star, ArrowRight } from "lucide-react";
import { useCoursesCatalog } from "@/features/courses/api";
import { CourseCard } from "@/features/courses/pages/CoursesListPage";

export function LandingPage() {
  const { data, isLoading } = useCoursesCatalog({
    page: 1,
    items_per_page: 4,
    sort_by: "popular",
  });
  const popularCourses = data?.data ?? [];

  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full bg-gradient-to-b from-primary/10 to-background py-20 lg:py-32">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
            Збагачуй словниковий запас <br className="hidden sm:inline" />
            <span className="text-primary">легко та впевнено</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">
            Приєднуйся до студентів, які досягають своїх цілей завдяки інтерактивним курсам, реальним темам та практичним вправам.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-base font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                Почати безкоштовно
              </Link>
              <Link
                to="/courses"
                className="inline-flex h-12 items-center justify-center rounded-md border border-input bg-background px-8 text-base font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                Переглянути курси
              </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="w-full py-20 lg:py-32">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Чому обирають Lingue Pro?</h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Усе необхідне для ефективного та сучасного навчання.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<Globe className="h-10 w-10 text-primary" />}
              title="Будь-яка мова"
              description="Доступ до широкого вибору мов і діалектів з усього світу."
            />
            <FeatureCard
              icon={<BookOpen className="h-10 w-10 text-primary" />}
              title="Реальні теми"
              description="Вивчай практичну лексику та граматику, яку можна використовувати одразу."
            />
            <FeatureCard
              icon={<MessageCircle className="h-10 w-10 text-primary" />}
              title="Інтерактивні уроки"
              description="Виконуй захоплюючі вправи, що перетворюють навчання на гру."
            />
            <FeatureCard
              icon={<Star className="h-10 w-10 text-primary" />}
              title="Відстежуй прогрес"
              description="Отримуй XP за кожну правильну відповідь та переходь на нові рівні."
            />
          </div>
        </div>
      </section>

      {/* Popular Courses Section */}
      <section className="w-full bg-muted/50 py-20 lg:py-32">
        <div className="container mx-auto px-4">
          <div className="mb-12 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Популярні курси</h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Почни свій шлях з найпопулярніших курсів нашої платформи.
              </p>
            </div>
            <Link
              to="/courses"
              className="group inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80"
            >
              Всі курси
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          
          {isLoading ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-[400px] animate-pulse rounded-2xl border border-border bg-card/50 shadow-sm" />
              ))}
            </div>
          ) : popularCourses.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              {popularCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
              Курси ще не додані.
            </div>
          )}
        </div>
      </section>
      
      {/* CTA Section */}
      <section className="w-full py-20 lg:py-32">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Готовий почати навчання?</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            Створи акаунт сьогодні і отримай доступ до свого першого заняття абсолютно безкоштовно.
          </p>
          <div className="mt-8 flex justify-center">
             <Link
              to="/register"
              className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-base font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Зареєструватися зараз
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center text-center p-6 rounded-2xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md">
      <div className="mb-4 rounded-full bg-primary/10 p-3 text-primary shadow-sm">
        {icon}
      </div>
      <h3 className="mb-2 text-xl font-bold">{title}</h3>
      <p className="text-sm text-muted-foreground leading-6">{description}</p>
    </div>
  );
}
