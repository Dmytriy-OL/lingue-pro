import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Globe,
  MessageCircle,
  Star,
  ArrowRight,
  CheckCircle2,
  Volume2,
  ShieldCheck,
  Search,
  Flame,
  Zap,
  Trophy,
  Award,
  ChevronDown,
  X,
  Check,
  Sparkles
} from "lucide-react";
import { useCoursesCatalog } from "@/features/courses/api";
import { CourseCard } from "@/features/courses/pages/CoursesListPage";

// --- Types for Interactive Components ---
interface VocabWord {
  english: string;
  transcription: string;
  options: string[];
  correctAnswer: string;
  translation: string;
  example: string;
}

export function LandingPage() {
  // Active showcase tab
  const [activeTab, setActiveTab] = useState<"stats" | "cards" | "verify">("stats");

  // 1. XP / Gamification interactive states
  const [xpProgress, setXpProgress] = useState(85);
  const [xpLevel, setXpLevel] = useState(1);
  const [xpTotal, setXpTotal] = useState(85);
  const [showXpToast, setShowXpToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // 2. Vocabulary trainer interactive states
  const vocabWords: VocabWord[] = [
    {
      english: "Persistent",
      transcription: "/pəˈsɪs.tənt/",
      options: ["наполегливий", "байдужий", "повільний"],
      correctAnswer: "наполегливий",
      translation: "наполегливий, стійкий, витривалий",
      example: "She is persistent in pursuing her goals."
    },
    {
      english: "Resilient",
      transcription: "/rɪˈzɪl.jənt/",
      options: ["неслухняний", "життєстійкий", "слабкий"],
      correctAnswer: "життєстійкий",
      translation: "життєстійкий, пружний, здатний швидко відновлюватися",
      example: "Our economy is resilient to external shocks."
    },
    {
      english: "Meticulous",
      transcription: "/məˈtɪk.jə.ləs/",
      options: ["ретельний", "швидкий", "веселий"],
      correctAnswer: "ретельний",
      translation: "ретельний, акуратний, педантичний",
      example: "He was meticulous about keeping his records clean."
    }
  ];

  const [vocabIndex, setVocabIndex] = useState(0);
  const [selectedVocabOption, setSelectedVocabOption] = useState<string | null>(null);
  const [vocabCorrect, setVocabCorrect] = useState<boolean | null>(null);
  const [vocabStreak, setVocabStreak] = useState(0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  const currentWord = (vocabWords[vocabIndex] ?? vocabWords[0]) as VocabWord;

  // 3. Certificate validator interactive states
  const [certCodeInput, setCertCodeInput] = useState("DEMO-CERT-2026");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedCert, setVerifiedCert] = useState<{
    id: string;
    studentName: string;
    courseName: string;
    grade: string;
    date: string;
    status: "valid" | "not_found";
  } | null>(null);


  // FAQ state
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Fetch courses from Catalog API
  const { data, isLoading } = useCoursesCatalog({
    page: 1,
    items_per_page: 4,
    sort_by: "popular",
  });
  const popularCourses = data?.data ?? [];

  // Play audio pronunciation simulation
  const handlePlayAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAudioPlaying(true);
    setTimeout(() => {
      setAudioPlaying(false);
    }, 1000);
  };

  // Claim XP simulation
  const handleClaimXp = () => {
    if (showXpToast) return; // avoid double clicks
    
    const xpGain = 15;
    setToastMessage(`+${xpGain} XP нараховано!`);
    setShowXpToast(true);
    setXpTotal((prev) => prev + xpGain);
    
    const newProgress = xpProgress + xpGain;
    if (newProgress >= 100) {
      setXpLevel((prev) => prev + 1);
      setXpProgress(newProgress - 100);
      setToastMessage(`+${xpGain} XP! Вітаємо, ви перейшли на Рівень ${xpLevel + 1}! 🎉`);
    } else {
      setXpProgress(newProgress);
    }

    setTimeout(() => {
      setShowXpToast(false);
    }, 2500);
  };

  // Submit certificate verification code
  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certCodeInput.trim()) return;

    setIsVerifying(true);
    setVerifiedCert(null);

    // Simulate cryptographic verification delay
    setTimeout(() => {
      setIsVerifying(false);
      const code = certCodeInput.trim().toUpperCase();
      if (code === "DEMO-CERT-2026" || code === "DEMO-123" || code === "UUID-987-DEF") {
        setVerifiedCert({
          id: code,
          studentName: "Дмитро Коваленко",
          courseName: "Англійська для IT: Професійна комунікація",
          grade: "Grade: A (96/100 XP)",
          date: "02.06.2026",
          status: "valid"
        });
      } else {
        setVerifiedCert({
          id: code,
          studentName: "",
          courseName: "",
          grade: "",
          date: "",
          status: "not_found"
        });
      }
    }, 850);
  };

  // Vocabulary question selection
  const handleSelectVocabOption = (option: string) => {
    if (selectedVocabOption !== null) return;
    
    setSelectedVocabOption(option);
    const isCorrect = option === currentWord.correctAnswer;
    setVocabCorrect(isCorrect);
    
    if (isCorrect) {
      setVocabStreak((prev) => prev + 1);
      setToastMessage("+10 XP за правильну відповідь!");
      setShowXpToast(true);
      setXpTotal((prev) => prev + 10);
      setTimeout(() => setShowXpToast(false), 1500);
    } else {
      setVocabStreak(0);
    }
  };

  // Go to next vocabulary card
  const handleNextVocab = () => {
    setSelectedVocabOption(null);
    setVocabCorrect(null);
    setIsFlipped(false);
    if (vocabIndex < vocabWords.length - 1) {
      setVocabIndex((prev) => prev + 1);
    } else {
      setVocabIndex(0); // Loop back or finish
    }
  };


  return (
    <div className="flex flex-col items-center overflow-hidden bg-background">
      
      {/* Toast Notification (XP feedback loop) */}
      {showXpToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3.5 text-xs sm:text-sm font-bold text-white shadow-2xl animate-bounce dark:bg-indigo-950 dark:text-indigo-200 border border-slate-800 dark:border-indigo-800/40">
          <Zap className="h-4 w-4 text-amber-400 fill-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-gradient-to-b from-indigo-50/60 via-background to-background py-24 dark:from-slate-900/30 lg:py-36 border-b border-slate-100 dark:border-slate-900">
        
        {/* Soft Background Decorative Glows */}
        <div className="absolute top-1/4 left-1/4 -z-20 h-96 w-96 rounded-full bg-indigo-300 opacity-20 blur-3xl dark:bg-indigo-900/20" />
        <div className="absolute top-1/3 right-1/4 -z-20 h-96 w-96 rounded-full bg-violet-300 opacity-20 blur-3xl dark:bg-violet-900/20" />
        
        {/* Modern Dotted Grid Overlay */}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:16px_28px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

        <div className="container mx-auto px-4 max-w-6xl text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/50 px-4 py-1.5 text-xs sm:text-sm font-semibold text-indigo-700 backdrop-blur-sm dark:border-indigo-500/20 dark:bg-indigo-950/20 dark:text-indigo-400">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400 animate-pulse" />
            <span>Інноваційна гейміфікована екосистема навчання</span>
          </div>
          
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl text-slate-900 dark:text-white leading-[1.1]">
            Збагачуй словниковий запас <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-indigo-400">
              легко та впевнено
            </span>
          </h1>
          
          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-slate-600 dark:text-slate-400 sm:text-xl leading-relaxed">
            Вивчай мову за допомогою методу інтервальних повторень, XP-прогресу, змагальних ліг та системи верифікації знань на базі унікальних сертифікатів.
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
              Переглянути курси
            </Link>
          </div>

          {/* Quick Platform Tags */}
          <div className="mt-16 flex flex-wrap justify-center gap-x-8 gap-y-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>Інтервальні повторення</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>XP квести & рівні</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>Верифіковані сертифікати</span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Platform Showcase Tabs */}
      <section id="features" className="w-full py-20 lg:py-28 bg-slate-50/30 dark:bg-slate-950/20">
        <div className="container mx-auto px-4 max-w-6xl">
          
          <div className="text-center mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-3.5 py-1.5 rounded-full">
              Інтерактивна демонстрація
            </span>
            <h2 className="text-3xl font-black mt-4 tracking-tight sm:text-4xl text-slate-900 dark:text-white">
              Спробуй платформу в дії
            </h2>
            <p className="mt-3 text-base sm:text-lg text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              Ознайомся з ключовими модулями інтерфейсу студента прямо зараз.
            </p>
          </div>

          {/* Tabs Selector Navigation */}
          <div className="flex justify-center border-b border-slate-200 dark:border-slate-800 mb-12">
            <div className="flex gap-2 sm:gap-6 overflow-x-auto pb-px">
              <button
                onClick={() => setActiveTab("stats")}
                className={`pb-4 px-2 text-sm sm:text-base font-bold whitespace-nowrap transition-all relative ${
                  activeTab === "stats"
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                }`}
              >
                📊 Гейміфікація та XP
                {activeTab === "stats" && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 dark:bg-indigo-400" />
                )}
              </button>
              <button
                onClick={() => setActiveTab("cards")}
                className={`pb-4 px-2 text-sm sm:text-base font-bold whitespace-nowrap transition-all relative ${
                  activeTab === "cards"
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                }`}
              >
                🗂️ Тренажер слів
                {activeTab === "cards" && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 dark:bg-indigo-400" />
                )}
              </button>
              <button
                onClick={() => setActiveTab("verify")}
                className={`pb-4 px-2 text-sm sm:text-base font-bold whitespace-nowrap transition-all relative ${
                  activeTab === "verify"
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                }`}
              >
                🛡️ Верифікація знань
                {activeTab === "verify" && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 dark:bg-indigo-400" />
                )}
              </button>
            </div>
          </div>

          {/* Interactive Tab Renderers */}
          <div className="grid gap-12 lg:grid-cols-12 items-center">
            
            {/* Left side details */}
            <div className="lg:col-span-5 space-y-6">
              {activeTab === "stats" && (
                <>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Ігровий інтерфейс квестів та ліг
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    Вивчення мови — це гра з реальними правилами. Заробляйте очки досвіду за кожну успішну відповідь, просувайтеся лігами та змагайтеся в таблиці лідерів.
                  </p>
                  
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
                        <Flame className="h-4 w-4 fill-current" />
                      </div>
                      <span>Щоденний стрік активності для закріплення звички</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                        <Zap className="h-4 w-4" />
                      </div>
                      <span>Підвищення рівнів аккаунта при накопиченні XP</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                        <Trophy className="h-4 w-4" />
                      </div>
                      <span>Глобальний та тижневий рейтинги кращих студентів</span>
                    </div>
                  </div>
                  
                  <div className="pt-4">
                    <button
                      onClick={handleClaimXp}
                      className="inline-flex h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white transition hover:bg-indigo-500 shadow-md shadow-indigo-600/15"
                    >
                      Натисніть для симуляції завдання
                    </button>
                  </div>
                </>
              )}

              {activeTab === "cards" && (
                <>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                    <BookOpen className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Метод інтервальних повторень (SRS)
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    Наш тренажер слів використовує алгоритм адаптивних повторень. Система пропонує слова для перевірки саме в той момент, коли ваш мозок готовий їх забути.
                  </p>

                  <div className="space-y-3.5">
                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                      <span>Картки містять транскрипцію та професійну вимову</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="h-5 w-5 text-indigo-500 shrink-0" />
                      <span>Автоматичне сортування важких термінів</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="h-5 w-5 text-violet-500 shrink-0" />
                      <span>Реальний контекст вживання для кожного терміну</span>
                    </div>
                  </div>
                  
                  <div className="pt-2 text-xs text-slate-450">
                    Поточна серія відповідей в тренажері: <strong className="text-indigo-600 dark:text-indigo-400 font-mono">{vocabStreak}</strong> 🔥
                  </div>
                </>
              )}

              {activeTab === "verify" && (
                <>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Унікальні цифрові сертифікати
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    Кожен сертифікат має унікальний криптографічний код (UUID), який записується в нашу базу даних. Роботодавці та викладачі можуть перевірити автентичність сертифіката студента в один клік.
                  </p>

                  <div className="space-y-3.5">
                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
                      <span>Публічний захищений реєстр випускників платформи</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <ShieldCheck className="h-5 w-5 text-indigo-500 shrink-0" />
                      <span>Захист від підробок та сертифікація за стандартами CEFR</span>
                    </div>
                  </div>

                  <div className="pt-2 text-xs text-slate-455">
                    Спробуйте верифікувати тестовий код: <code className="bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded font-bold font-mono text-indigo-600 dark:text-indigo-400">DEMO-CERT-2026</code>
                  </div>
                </>
              )}
            </div>

            {/* Right side live interactive mockup */}
            <div className="lg:col-span-7 flex justify-center w-full">
              <div className="w-full max-w-[560px] rounded-3xl border border-slate-200/80 bg-slate-100/50 p-4 sm:p-6 dark:border-slate-800/80 dark:bg-slate-900/30 flex items-center justify-center min-h-[380px] shadow-sm">
                
                {/* 1. GAMIFICATION INTERACTIVE MOCKUP */}
                {activeTab === "stats" && (
                  <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-950/70 transition duration-300">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold">
                          ДК
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Дмитро Коваленко</h4>
                          <span className="text-[10px] text-slate-450 font-semibold">Студент • Золота Ліга</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] font-bold text-amber-500 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-full">
                        <Flame className="h-3.5 w-3.5 fill-current" />
                        <span>5 днів стрік</span>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-100 dark:border-slate-850">
                        <span className="text-[10px] text-slate-405 font-bold uppercase tracking-wider block mb-1">
                          Рівень Профілю
                        </span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-black text-slate-800 dark:text-white">
                            Lvl {xpLevel}
                          </span>
                          <span className="text-xs text-slate-400">Новачок</span>
                        </div>
                        
                        <div className="mt-3.5">
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                            <span>Досвід (XP)</span>
                            <span>{xpProgress}/100 XP</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-850">
                            <div
                              className="h-full rounded-full bg-indigo-600 transition-all duration-500 shadow-sm"
                              style={{ width: `${xpProgress}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl bg-indigo-600/5 dark:bg-indigo-950/20 p-4 border border-indigo-100/50 dark:border-indigo-900/30 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider block mb-1">
                            Сумарний Прогрес
                          </span>
                          <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400">
                            {xpTotal}
                          </span>
                          <span className="text-xs text-slate-400 block mt-0.5">очок досвіду накопичено</span>
                        </div>
                        
                        <button
                          onClick={handleClaimXp}
                          className="mt-3 w-full h-8 text-[11px] font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition flex items-center justify-center gap-1 shadow-sm"
                        >
                          <Zap className="h-3.5 w-3.5 fill-current" />
                          Виконати завдання (+15 XP)
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. VOCABULARY TRAINER INTERACTIVE MOCKUP */}
                {activeTab === "cards" && (
                  <div className="w-full max-w-[340px] flex flex-col gap-4">
                    <div className="w-full bg-white rounded-2xl border border-slate-200/80 p-5 shadow-lg dark:bg-slate-950 dark:border-slate-800 flex flex-col justify-between min-h-[260px]">
                      
                      <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-50 dark:border-slate-900 pb-2">
                        <span>Англійська мова</span>
                        <span>Картка {vocabIndex + 1} з 3</span>
                      </div>

                      <div className="my-auto text-center py-4">
                        {!isFlipped ? (
                          <>
                            <h4 className="text-3xl font-black text-slate-800 dark:text-slate-100">
                              {currentWord.english}
                            </h4>
                            <span className="text-xs text-indigo-500 font-mono mt-1 block">
                              {currentWord.transcription}
                            </span>
                            <div className="mt-3 flex justify-center">
                              <button
                                onClick={handlePlayAudio}
                                className={`p-2 rounded-full transition-all ${
                                  audioPlaying
                                    ? "bg-indigo-100 text-indigo-600 scale-90 dark:bg-indigo-950"
                                    : "bg-indigo-50 hover:bg-indigo-100 text-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
                                }`}
                              >
                                <Volume2 className={`h-4 w-4 ${audioPlaying ? "animate-pulse" : ""}`} />
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="animate-fade-in space-y-2">
                            <h4 className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                              {currentWord.translation}
                            </h4>
                            <p className="text-xs italic leading-relaxed text-slate-500 dark:text-slate-400 max-w-[240px] mx-auto">
                              "{currentWord.example}"
                            </p>
                          </div>
                        )}
                      </div>

                      {selectedVocabOption === null ? (
                        <div className="space-y-1.5 mt-2">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block text-center mb-1">
                            Оберіть правильний переклад
                          </p>
                          {currentWord.options.map((opt) => (
                            <button
                              key={opt}
                              onClick={() => handleSelectVocabOption(opt)}
                              className="w-full py-2 px-3.5 text-xs text-left font-semibold rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50/50 hover:border-indigo-200 transition-all dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-indigo-950/30"
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="mt-2 space-y-3">
                          <div className={`p-3 rounded-xl border text-center text-xs font-bold flex items-center justify-center gap-1.5 ${
                            vocabCorrect
                              ? "bg-emerald-50 border-emerald-250 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-900/30 dark:text-emerald-400"
                              : "bg-rose-50 border-rose-250 text-rose-700 dark:bg-rose-950/30 dark:border-rose-900/30 dark:text-rose-400 animate-shake"
                          }`}>
                            {vocabCorrect ? (
                              <>
                                <Check className="h-4 w-4" />
                                <span>Правильно! +10 XP</span>
                              </>
                            ) : (
                              <>
                                <X className="h-4 w-4" />
                                <span>Неправильно. Правильна відповідь: {currentWord.correctAnswer}</span>
                              </>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => setIsFlipped(!isFlipped)}
                              className="flex-1 py-2 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400 transition"
                            >
                              {isFlipped ? "Приховати деталi" : "Переглянути приклад"}
                            </button>
                            <button
                              onClick={handleNextVocab}
                              className="flex-1 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition shadow-sm"
                            >
                              Далі
                            </button>
                          </div>
                        </div>
                      )}

                    </div>
                  </div>
                )}

                {/* 3. CERTIFICATE VERIFICATION WIDGET */}
                {activeTab === "verify" && (
                  <div className="w-full max-w-[420px] flex flex-col gap-4">
                    <div className="w-full bg-white rounded-2xl border border-slate-200/80 p-5 shadow-lg dark:bg-slate-950 dark:border-slate-800">
                      <div className="flex items-center gap-2 mb-2">
                        <ShieldCheck className="h-5 w-5 text-emerald-500" />
                        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-250">Перевірка автентичності</h4>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-normal">
                        Введіть UUID-код з сертифіката студента для верифікації його статусу в реєстрі.
                      </p>

                      <form onSubmit={handleVerifySubmit} className="space-y-3">
                        <div className="relative">
                          <input
                            type="text"
                            value={certCodeInput}
                            onChange={(e) => setCertCodeInput(e.target.value)}
                            placeholder="Код сертифіката..."
                            className="w-full h-10 rounded-xl border border-slate-200 pl-3 pr-10 text-xs bg-slate-50 dark:bg-slate-900 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          />
                          <button
                            type="submit"
                            className="absolute right-2.5 top-2.5 text-slate-450 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                          >
                            <Search className="h-4 w-4" />
                          </button>
                        </div>

                        <button
                          type="submit"
                          disabled={isVerifying}
                          className="w-full h-9 rounded-xl bg-indigo-600 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50 transition shadow-sm"
                        >
                          {isVerifying ? "Перевірка в базі даних..." : "Верифікувати сертифікат"}
                        </button>
                      </form>
                    </div>

                    {verifiedCert && (
                      <div className="w-full bg-white rounded-2xl border border-slate-200/85 p-5 shadow-lg dark:bg-slate-950 dark:border-slate-800 animate-fade-in">
                        {verifiedCert.status === "valid" ? (
                          <div className="space-y-4">
                            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 p-3 flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white">
                                <Award className="h-5 w-5" />
                              </div>
                              <div>
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider block">
                                  Реєстр сертифікатів
                                </span>
                                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                  Сертифікат верифіковано • Дійсний
                                </span>
                              </div>
                            </div>

                            <div className="space-y-2 text-xs border-t border-slate-100 dark:border-slate-900 pt-3">
                              <div className="flex justify-between">
                                <span className="text-slate-400">Випускник:</span>
                                <strong className="text-slate-800 dark:text-slate-200">{verifiedCert.studentName}</strong>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Курс:</span>
                                <strong className="text-slate-800 dark:text-slate-200 text-right max-w-[200px] truncate">{verifiedCert.courseName}</strong>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Оцінка знань:</span>
                                <strong className="text-emerald-600 dark:text-emerald-400">{verifiedCert.grade}</strong>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Дата випуску:</span>
                                <strong className="text-slate-800 dark:text-slate-200">{verifiedCert.date}</strong>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-center dark:bg-rose-950/20 dark:border-rose-900/30">
                            <span className="text-[10px] text-rose-600 dark:text-rose-455 font-bold uppercase tracking-wider block">
                              Помилка верифікації
                            </span>
                            <span className="text-xs font-bold text-rose-700 dark:text-rose-455 mt-1 block">
                              Код "{verifiedCert.id}" не знайдено в нашому реєстрі.
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                  </div>
                )}

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Popular Courses Section */}
      <section className="w-full bg-slate-50/50 py-20 lg:py-28 dark:bg-slate-950/20 border-b border-slate-100 dark:border-slate-900">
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
              Курси ще не додані на сервер. Створіть перший курс через панель викладача!
            </div>
          )}

        </div>
      </section>

      {/* Platform Key Metrics */}
      <section id="stats" className="w-full py-20 lg:py-28">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">

            <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-850 bg-card text-center shadow-sm hover:shadow-md hover:-translate-y-0.5 transition duration-300">
              <div className="text-4xl sm:text-5xl font-black text-indigo-600 dark:text-indigo-400 mb-2">98%</div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-250">Досягнення цілей</div>
              <div className="text-xs text-slate-450 dark:text-slate-500 mt-1.5 leading-relaxed">
                користувачів успішно складають фінальні квести та тести
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-850 bg-card text-center shadow-sm hover:shadow-md hover:-translate-y-0.5 transition duration-300">
              <div className="text-4xl sm:text-5xl font-black text-indigo-600 dark:text-indigo-400 mb-2">10k+</div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-250">Активних студентів</div>
              <div className="text-xs text-slate-450 dark:text-slate-500 mt-1.5 leading-relaxed">
                вивчають та закріплюють іноземні мови щодня
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-850 bg-card text-center shadow-sm hover:shadow-md hover:-translate-y-0.5 transition duration-300">
              <div className="text-4xl sm:text-5xl font-black text-indigo-600 dark:text-indigo-400 mb-2">15+</div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-250">Мовних напрямків</div>
              <div className="text-xs text-slate-450 dark:text-slate-500 mt-1.5 leading-relaxed">
                від англійської та німецької до іспанської та польської
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-850 bg-card text-center shadow-sm hover:shadow-md hover:-translate-y-0.5 transition duration-300">
              <div className="text-4xl sm:text-5xl font-black text-amber-500 mb-2 flex justify-center items-center gap-1">4.9★</div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-250">Середня оцінка</div>
              <div className="text-xs text-slate-450 dark:text-slate-500 mt-1.5 leading-relaxed">
                за відгуками студентів та ефективністю інтервальних повторень
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section className="w-full py-20 bg-slate-50/30 dark:bg-slate-950/20 border-t border-b border-slate-100 dark:border-slate-900">
        <div className="container mx-auto px-4 max-w-6xl">
          
          <div className="mb-16 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-3.5 py-1.5 rounded-full">
              Чому ми
            </span>
            <h2 className="text-3xl font-black mt-4 tracking-tight sm:text-4xl text-slate-900 dark:text-white">
              Чому обирають Lingue Pro?
            </h2>
            <p className="mt-3 text-base text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Інтерактивна методологія розроблена для глибокого та довготривалого запам'ятовування.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<Globe className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />}
              title="Широкий вибір мов"
              description="Доступ до популярних європейських мов різного рівня складності (від A1 до C2)."
            />
            <FeatureCard
              icon={<BookOpen className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />}
              title="Практичний фокус"
              description="Вивчайте лише ту лексику та граматику, яку можна використовувати в житті одразу."
            />
            <FeatureCard
              icon={<MessageCircle className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />}
              title="Гейміфіковані квести"
              description="Проходження уроків побудоване як система місій, що робить навчання захоплюючим."
            />
            <FeatureCard
              icon={<Star className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />}
              title="Реєстр сертифікатів"
              description="Отримайте криптографічно підписаний сертифікат після успішного складання тестів."
            />
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="w-full py-20 lg:py-28">
        <div className="container mx-auto px-4 max-w-6xl">
          
          <div className="mb-16 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-3.5 py-1.5 rounded-full">
              Відгуки студентів
            </span>
            <h2 className="text-3xl font-black mt-4 tracking-tight sm:text-4xl text-slate-900 dark:text-white">
              Що говорять про Lingue Pro
            </h2>
            <p className="mt-3 text-base text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Реальні відгуки користувачів, які готувалися до іспитів та співбесід за допомогою нашої платформи.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            
            <div className="p-6 sm:p-8 rounded-2xl border border-slate-100 dark:border-slate-850 bg-card shadow-sm flex flex-col justify-between">
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-450 italic leading-relaxed">
                "Готувалася до складання ЄВІ з англійської мови. Система інтервальних повторень слів у тренажері — це знахідка. За 2 місяці повністю вивчила специфічний академічний словниковий запас та склала іспит на 190+ балів."
              </p>
              <div className="flex items-center gap-3.5 mt-6 pt-6 border-t border-slate-100 dark:border-slate-900">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 font-bold dark:bg-indigo-950/45 dark:text-indigo-400 text-xs">
                  ОЛ
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Олена Левченко</h4>
                  <span className="text-[10px] text-slate-450 block">Студентка КНУ</span>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl border border-slate-100 dark:border-slate-850 bg-card shadow-sm flex flex-col justify-between">
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-455 italic leading-relaxed">
                "Терміново потрібна була бізнес-англійська для проходження технічних інтерв'ю. Завдяки курсам на Lingue Pro з ІТ-лексики та карткам з вимовами почувався дуже впевнено на співбесіді. Отриманий сертифікат прикріпив до резюме."
              </p>
              <div className="flex items-center gap-3.5 mt-6 pt-6 border-t border-slate-100 dark:border-slate-900">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 font-bold dark:bg-indigo-950/45 dark:text-indigo-400 text-xs">
                  МШ
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Максим Шевченко</h4>
                  <span className="text-[10px] text-slate-455 block">QA Engineer</span>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl border border-slate-100 dark:border-slate-850 bg-card shadow-sm flex flex-col justify-between">
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-455 italic leading-relaxed">
                "Стрік активності та XP ліги нереально мотивують. Спочатку здавалося, що вивчення мови — це рутина, але коли бачиш як інші обходять тебе у рейтингу, то одразу хочеться пройти ще пару завдань. Дуже крутий UX!"
              </p>
              <div className="flex items-center gap-3.5 mt-6 pt-6 border-t border-slate-100 dark:border-slate-900">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 font-bold dark:bg-indigo-950/45 dark:text-indigo-400 text-xs">
                  ІМ
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Ірина Мельник</h4>
                  <span className="text-[10px] text-slate-455 block">UX/UI Дизайнер</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="w-full py-20 bg-slate-50/30 dark:bg-slate-950/20 border-t border-slate-100 dark:border-slate-900">
        <div className="container mx-auto px-4 max-w-3xl">
          
          <div className="mb-14 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-3.5 py-1.5 rounded-full">
              Допомога
            </span>
            <h2 className="text-3xl font-black mt-4 tracking-tight sm:text-4xl text-slate-900 dark:text-white">
              Поширені запитання
            </h2>
            <p className="mt-3 text-base text-slate-500 dark:text-slate-400">
              Дізнайтеся більше про навчальну програму та особливості платформи.
            </p>
          </div>

          <div className="space-y-3.5">
            {[
              {
                question: "Як працює система верифікації сертифікатів?",
                answer: "Після успішного складання фінального тесту курсу system генерує офіційний сертифікат з унікальним UUID кодом. Будь-який роботодавець або університет може ввести цей код у нашому реєстрі, щоб підтвердити ваші оцінки."
              },
              {
                question: "Що дає Pro тариф (Premium доступ)?",
                answer: "Користувачі з Pro тарифом отримують необмежений доступ до преміум-курсів професійного спрямування, розширену статистику успішності, можливість завантажувати сертифікати у форматі PDF та пріоритетну перевірку письмових завдань."
              },
              {
                question: "Які мови доступні для вивчення?",
                answer: "Наразі на платформі доступний каталог курсів з англійської 🇬, німецької 🇩🇪 та польської 🇵🇱 мов. Ми постійно розширюємо перелік напрямків за допомогою залучення сертифікованих викладачів."
              },
              {
                question: "Як метод інтервальних повторень допомагає у навчанні?",
                answer: "Він базується на кривій забування. Замість багаторазового зазубрювання слів поспіль, тренажер слів показує вам термін через зростаючі інтервали часу. Це переносить слова з короткочасної пам'яті в довготривалу."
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
