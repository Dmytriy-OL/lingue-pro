import { Link } from "react-router-dom";
import { BookOpen, Globe, MessageCircle, Star } from "lucide-react";

export function LandingPage() {
  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full bg-gradient-to-b from-primary/10 to-background py-20 lg:py-32">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
            Master a new language <br className="hidden sm:inline" />
            <span className="text-primary">with confidence</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">
            Join thousands of learners achieving their goals through interactive lessons, real-life topics, and a supportive community.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-base font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Get Started for Free
            </Link>
            <Link
              to="/courses"
              className="inline-flex h-12 items-center justify-center rounded-md border border-input bg-background px-8 text-base font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Explore Lessons
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="w-full py-20 lg:py-32">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Why choose Lingue Pro?</h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Everything you need to learn efficiently and effectively.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<Globe className="h-10 w-10 text-primary" />}
              title="Learn Any Language"
              description="Access a wide variety of languages and dialects from around the globe."
            />
            <FeatureCard
              icon={<BookOpen className="h-10 w-10 text-primary" />}
              title="Real-life Topics"
              description="Study practical vocabulary and grammar that you can use immediately."
            />
            <FeatureCard
              icon={<MessageCircle className="h-10 w-10 text-primary" />}
              title="Interactive Lessons"
              description="Engage with exercises that make learning feel less like a chore."
            />
            <FeatureCard
              icon={<Star className="h-10 w-10 text-primary" />}
              title="Track Progress"
              description="Earn certificates and see your improvement day by day."
            />
          </div>
        </div>
      </section>

      {/* Popular Languages Section */}
      <section className="w-full bg-muted/50 py-20 lg:py-32">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Popular Languages</h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Start your journey with our most requested language courses.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <LanguageCard name="English" level="Beginner to Advanced" flag="🇬🇧" />
            <LanguageCard name="Spanish" level="Beginner to Intermediate" flag="🇪🇸" />
            <LanguageCard name="French" level="Beginner to Advanced" flag="🇫🇷" />
            <LanguageCard name="German" level="Beginner to Intermediate" flag="🇩🇪" />
          </div>
        </div>
      </section>
      
      {/* CTA Section */}
      <section className="w-full py-20 lg:py-32">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Ready to start learning?</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            Create an account today and get access to your first lesson completely free. No credit card required.
          </p>
          <div className="mt-8 flex justify-center">
             <Link
              to="/register"
              className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-base font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Sign Up Now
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
      <div className="mb-4 rounded-full bg-primary/10 p-3">
        {icon}
      </div>
      <h3 className="mb-2 text-xl font-semibold">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}

function LanguageCard({ name, level, flag }: { name: string; level: string; flag: string }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border bg-card p-6 text-card-foreground shadow-sm transition-all hover:-translate-y-1 hover:shadow-md cursor-pointer">
      <div className="flex items-center justify-between mb-4">
        <span className="text-4xl">{flag}</span>
        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </div>
      </div>
      <h3 className="text-xl font-bold">{name}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{level}</p>
    </div>
  );
}
