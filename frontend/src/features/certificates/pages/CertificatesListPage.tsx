import { useState } from "react";
import { Link } from "react-router-dom";
import { 
  Award, 
  Calendar, 
  BadgeCheck, 
  ExternalLink, 
  Share2, 
  Copy, 
  Check, 
  Search, 
  GraduationCap
} from "lucide-react";
import { useMyCertificates } from "@/features/certificates/api";

export function CertificatesListPage() {
  const { data: certificates = [], isLoading, isError, error } = useMyCertificates();
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const filteredCertificates = certificates.filter((cert) => 
    cert.course_title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCopy = (code: string) => {
    const url = `${window.location.origin}/certificates/verify/${code}`;
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <section className="relative -m-4 overflow-hidden rounded-[2rem] bg-gradient-to-br from-background via-amber-500/5 to-indigo-500/10 p-4 md:-m-6 md:p-6">
      {/* Decorative blurred background shapes */}
      <div className="pointer-events-none absolute -right-28 top-16 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -left-28 top-96 h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative flex flex-col gap-7">
        {/* Banner Card */}
        <div className="overflow-hidden rounded-[2rem] border border-white/40 bg-card/90 shadow-2xl shadow-amber-500/5 backdrop-blur">
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 p-7 text-primary-foreground md:p-10">
            {/* Ambient glows */}
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-500/15 blur-xl animate-pulse" />
            <div className="absolute -bottom-24 left-16 h-72 w-72 rounded-full bg-indigo-500/15 blur-xl" />
            
            <div className="relative grid gap-8 lg:grid-cols-[1fr_300px] lg:items-end">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-bold text-amber-400 shadow-sm backdrop-blur">
                  <Award className="h-4 w-4 text-amber-400" />
                  Академічні досягнення
                </span>
                <h1 className="mt-5 max-w-4xl text-4xl font-black tracking-tight text-white md:text-5xl lg:text-6xl">
                  Твої Сертифікати
                </h1>
                <p className="mt-5 max-w-3xl text-sm leading-6 text-slate-300 md:text-base">
                  Тут зібрані всі твої офіційні підтвердження знань. Кожен сертифікат містить унікальний код верифікації, яким ти можеш поділитися з роботодавцями чи додати до свого резюме.
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/25 backdrop-blur-xl flex flex-col items-center justify-center text-center">
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400 mb-3 shadow-inner">
                  <BadgeCheck className="h-8 w-8" />
                </div>
                <p className="text-xs text-slate-400 font-medium">Отримано сертифікатів</p>
                <p className="text-4xl font-black text-white mt-1">{certificates.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Certificates Section */}
        <div className="rounded-[2rem] border border-border/70 bg-card/90 p-6 shadow-xl shadow-slate-200/50 backdrop-blur md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-border/60 pb-6">
            <div>
              <span className="w-fit rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-700">
                Досягнення
              </span>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 md:text-3xl">Мої Сертифікати</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Керуй своїми сертифікатами та переглядай сторінки публічної верифікації.
              </p>
            </div>

            {/* Search Input */}
            {certificates.length > 0 && (
              <div className="relative w-full md:w-80">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-muted-foreground">
                  <Search className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  placeholder="Пошук курсу..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-2xl border border-border bg-background text-sm font-medium transition placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="mt-7 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-80 animate-pulse rounded-3xl bg-muted/60 border border-border/50" />
              ))}
            </div>
          ) : isError ? (
            <div className="mt-7 rounded-3xl border border-destructive/20 bg-destructive/10 p-6 text-sm font-medium text-destructive">
              {error.message || "Помилка завантаження сертифікатів."}
            </div>
          ) : certificates.length === 0 ? (
            <div className="mt-7 rounded-3xl border border-dashed bg-background/50 p-12 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 shadow-sm mb-4">
                <Award className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-800">У вас ще немає отриманих сертифікатів</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Щоб отримати сертифікат, пройдіть будь-який з наших мовних курсів на 100%. Всі пройдені матеріали та тести автоматично сформують ваш офіційний сертифікат про закінчення курсу!
              </p>
              <Link
                to="/courses"
                className="mt-6 inline-flex h-11 items-center justify-center rounded-2xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
              >
                <GraduationCap className="mr-2 h-4 w-4" />
                Перейти до каталогу курсів
              </Link>
            </div>
          ) : filteredCertificates.length === 0 ? (
            <div className="mt-7 rounded-3xl border border-dashed bg-background/50 p-10 text-center">
              <p className="text-sm text-muted-foreground">Не знайдено сертифікатів за запитом "{searchQuery}"</p>
            </div>
          ) : (
            <div className="mt-7 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {filteredCertificates.map((cert) => {
                const formattedDate = new Date(cert.awarded_at).toLocaleDateString("uk-UA", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                });
                
                return (
                  <article 
                    key={cert.certificate_code}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/70 bg-background shadow-sm transition duration-300 hover:-translate-y-1 hover:border-amber-500/30 hover:shadow-xl hover:shadow-amber-500/5"
                  >
                    {/* Decorative Top Accent Stripe */}
                    <div className="h-2 w-full bg-gradient-to-r from-amber-600 via-amber-400 to-indigo-600" />
                    
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Level and Badge */}
                        <div className="flex items-center justify-between mb-4">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-700">
                            Рівень {cert.course_level}
                          </span>
                          <BadgeCheck className="h-6 w-6 text-emerald-500 drop-shadow-sm" />
                        </div>
                        
                        {/* Title */}
                        <h3 className="line-clamp-2 text-xl font-bold tracking-tight text-slate-800 leading-snug group-hover:text-amber-700 transition">
                          {cert.course_title}
                        </h3>
                        
                        {/* Recipient */}
                        <p className="text-xs text-muted-foreground mt-2 font-medium">
                          Видано: <span className="text-slate-700 font-bold">{cert.user_name}</span>
                        </p>
                      </div>
                      
                      <div className="mt-6 pt-4 border-t border-border/60">
                        {/* Award Date */}
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="h-4 w-4 text-amber-600" />
                          <span>{formattedDate}</span>
                        </div>
                        
                        {/* Code Display */}
                        <div className="mt-3 flex items-center justify-between rounded-xl bg-muted/50 p-2.5 border border-border/40 font-mono text-[10px] text-slate-500">
                          <span className="truncate max-w-[150px] font-medium select-all">
                            Код: {cert.certificate_code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(cert.certificate_code)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-amber-600 transition"
                            title="Копіювати посилання на сертифікат"
                          >
                            {copiedCode === cert.certificate_code ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        
                        {/* Action buttons */}
                        <div className="mt-4 grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(cert.certificate_code)}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-background text-xs font-bold text-slate-700 transition hover:bg-muted"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            Поділитись
                          </button>
                          <Link
                            to={`/certificates/verify/${cert.certificate_code}`}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/10 transition hover:-translate-y-0.5 hover:bg-primary/95"
                          >
                            Переглянути
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
