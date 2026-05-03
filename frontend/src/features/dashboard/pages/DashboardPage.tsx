import { Link } from "react-router-dom";
import { PlayCircle, BookOpen, Trophy } from "lucide-react";
import { PageHeader } from "@/shared/components/PageHeader";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getFullName } from "@/shared/lib/format";

export function DashboardPage() {
  const { user } = useAuth();

  return (
    <section className="flex flex-col gap-8">
      <PageHeader
        title={`Hello${user ? `, ${getFullName(user.name, user.surname)}` : ""}!`}
        description="Welcome back! Ready to continue your language journey?"
      />
      
      {/* Stats Row */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard 
          label="Current Streak" 
          value="3 days" 
          icon={<Trophy className="h-5 w-5 text-yellow-500" />} 
        />
        <StatCard 
          label="Lessons Completed" 
          value="12" 
          icon={<BookOpen className="h-5 w-5 text-blue-500" />} 
        />
        <StatCard 
          label="Vocabulary Words" 
          value="145" 
          icon={<PlayCircle className="h-5 w-5 text-green-500" />} 
        />
      </div>

      {/* Main Content Area */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        
        {/* Continue Learning */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <h2 className="text-xl font-semibold tracking-tight">Continue Learning</h2>
          <div className="rounded-xl border bg-card p-6 shadow-sm flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">🇪🇸</span>
                <span className="font-medium text-muted-foreground">Spanish for Beginners</span>
              </div>
              <h3 className="text-2xl font-bold mb-1">Topic 4: Ordering Food</h3>
              <p className="text-muted-foreground">Learn how to order food and drinks in a restaurant.</p>
              
              <div className="mt-4 flex items-center gap-4">
                <div className="h-2 w-full max-w-[200px] rounded-full bg-secondary overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: "60%" }} />
                </div>
                <span className="text-sm font-medium">60%</span>
              </div>
            </div>
            
            <Link 
              to="/lessons/1" 
              className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-base font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring whitespace-nowrap"
            >
              Resume Lesson
            </Link>
          </div>
        </div>

        {/* Recommended Topics */}
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold tracking-tight">Recommended</h2>
          <div className="flex flex-col gap-3">
            <RecommendedCard title="Travel Essentials" level="Beginner" flag="🌍" />
            <RecommendedCard title="Business Meetings" level="Intermediate" flag="💼" />
            <RecommendedCard title="Making Friends" level="Beginner" flag="👋" />
          </div>
        </div>

      </div>
    </section>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  );
}

function RecommendedCard({ title, level, flag }: { title: string; level: string; flag: string }) {
  return (
    <Link to="/courses" className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm transition-all hover:bg-muted/50">
      <div className="flex items-center gap-3">
        <span className="text-2xl">{flag}</span>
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
