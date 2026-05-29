import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer, ShieldCheck, Award, Calendar, BadgeCheck, FileCheck } from "lucide-react";
import { useVerifyCertificate } from "@/features/certificates/api";

export function CertificateVerifyPage() {
  const { code } = useParams<{ code: string }>();
  const { data: cert, isLoading, isError } = useVerifyCertificate(code);

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[600px] flex-col items-center justify-center gap-4">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <Award className="h-10 w-10 text-primary animate-pulse" />
        </div>
        <p className="text-sm font-semibold text-muted-foreground animate-pulse">
          Завантаження та верифікація сертифікату...
        </p>
      </div>
    );
  }

  if (isError || !cert) {
    return (
      <div className="flex min-h-[500px] flex-col items-center justify-center gap-4 text-center px-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <Award className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Сертифікат не знайдено</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Наданий код верифікації недійсний або сертифікат було видалено з бази даних.
        </p>
        <Link
          to="/dashboard"
          className="mt-2 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          Повернутися на головну
        </Link>
      </div>
    );
  }

  const formattedDate = new Date(cert.awarded_at).toLocaleDateString("uk-UA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex min-h-screen flex-col items-center justify-start py-8 px-4 bg-muted/30">
      {/* Self-contained CSS Stylesheet for printing */}
      <style>{`
        @media print {
          body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          .print-area {
            position: absolute !important;
            left: 50% !important;
            top: 50% !important;
            transform: translate(-50%, -50%) !important;
            width: 297mm !important; /* A4 landscape width */
            height: 210mm !important; /* A4 landscape height */
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: #fdfbf7 !important; /* Force elegant parchment background color */
          }
        }
        @page {
          size: A4 landscape;
          margin: 0;
        }
      `}</style>

      {/* Top Header - Hidden when printing */}
      <div className="no-print w-full max-w-5xl mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between bg-card p-4 rounded-2xl border border-border shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            to="/profile"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border hover:bg-muted transition text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-500" />
              Верифікований сертифікат
            </h1>
            <p className="text-xs text-muted-foreground font-mono">
              Код: {cert.certificate_code}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:shadow-xl"
          >
            <Printer className="h-4 w-4" />
            Друкувати / Завантажити PDF
          </button>
        </div>
      </div>

      {/* Public Verification Status banner - Hidden when printing */}
      <div className="no-print w-full max-w-5xl mb-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex gap-3 items-start">
        <BadgeCheck className="h-6 w-6 text-emerald-500 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400">Цей сертифікат успішно верифіковано</h4>
          <p className="text-xs text-emerald-700/80 dark:text-emerald-500/80 mt-1">
            Наш офіційний реєстр підтверджує, що користувач <strong>{cert.user_name}</strong> вдало завершив курс <strong>{cert.course_title}</strong> і виконав усі необхідні практичні завдання.
          </p>
        </div>
      </div>

      {/* Certificate Core Printable Sheet - elegant, vintage, premium styling */}
      <div 
        className="print-area w-full max-w-[900px] aspect-[1.414] relative overflow-hidden bg-[#fdfbf7] p-12 shadow-2xl rounded-sm flex flex-col justify-between items-center select-none text-slate-800"
        style={{
          border: cert.course_certificate_url ? "none" : "16px double rgba(146, 64, 14, 0.25)",
        }}
      >
        {cert.course_certificate_url ? (
          <img 
            src={cert.course_certificate_url} 
            alt="Certificate Background" 
            className="absolute inset-0 w-full h-full object-cover z-0"
          />
        ) : (
          <>
            {/* Decorative corner patterns */}
            <div className="absolute top-4 left-4 w-12 h-12 border-t-2 border-l-2 border-amber-800/30 z-10" />
            <div className="absolute top-4 right-4 w-12 h-12 border-t-2 border-r-2 border-amber-800/30 z-10" />
            <div className="absolute bottom-4 left-4 w-12 h-12 border-b-2 border-l-2 border-amber-800/30 z-10" />
            <div className="absolute bottom-4 right-4 w-12 h-12 border-b-2 border-r-2 border-amber-800/30 z-10" />
            
            {/* Subtle background water-mark */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03] z-0">
              <Award className="h-[400px] w-[400px]" />
            </div>
          </>
        )}

        {/* Certificate Header */}
        <div className="text-center w-full flex flex-col items-center z-10">
          <div className="flex items-center gap-2 text-amber-800 font-serif font-black tracking-widest text-xs uppercase mb-4">
            <span className="h-0.5 w-6 bg-amber-800/30" />
            Lingue Pro Academy
            <span className="h-0.5 w-6 bg-amber-800/30" />
          </div>
          <h2 className="font-serif font-light tracking-wider text-amber-900/90 text-3xl sm:text-4xl uppercase">
            Сертифікат про завершення
          </h2>
          <p className="text-slate-500 font-serif italic text-sm mt-3">
            Цим сертифікатом ми урочисто засвідчуємо, що
          </p>
        </div>

        {/* Student Name */}
        <div className="text-center w-full my-6 z-10">
          <h3 className="font-serif text-amber-950 font-bold tracking-tight text-3xl sm:text-4xl border-b border-amber-800/20 pb-2 max-w-[80%] mx-auto leading-relaxed">
            {cert.user_name}
          </h3>
          <p className="text-slate-500 text-xs sm:text-sm font-serif italic mt-3">
            успішно пройшов та повністю завершив навчальний курс
          </p>
        </div>

        {/* Course Info */}
        <div className="text-center w-full z-10">
          <h4 className="text-slate-900 font-serif font-bold text-xl sm:text-2xl tracking-tight leading-relaxed max-w-[85%] mx-auto">
            {cert.course_title}
          </h4>
          <div className="flex items-center justify-center gap-6 text-xs text-slate-500 font-serif mt-3">
            <span className="px-3 py-1 bg-amber-800/5 rounded-full text-amber-900 font-bold">
              Level {cert.course_level}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formattedDate}
            </span>
          </div>
        </div>

        {/* Signatures & Wax Seal section */}
        <div className="w-full flex items-end justify-between px-8 mt-4 z-10">
          
          {/* Signature Left */}
          <div className="w-40 text-center flex flex-col items-center">
            <div className="font-serif italic text-amber-900/80 text-lg leading-none mb-1 font-semibold select-none h-8 flex items-end">
              Alexander K.
            </div>
            <div className="w-full border-t border-slate-300 my-1" />
            <p className="text-[10px] text-slate-400 font-serif uppercase tracking-widest">
              Директор Академії
            </p>
          </div>

          {/* Golden Seal of Authenticity Middle */}
          <div className="relative flex items-center justify-center w-24 h-24 shrink-0 transition-transform duration-700 hover:scale-105">
            {/* Outer golden border */}
            <div className="absolute inset-0 rounded-full border-4 border-dashed border-amber-500/40 animate-[spin_40s_linear_infinite]" />
            {/* Gold Wax Body */}
            <div className="absolute w-[72px] h-[72px] rounded-full bg-gradient-to-br from-amber-300 via-amber-500 to-amber-600 shadow-lg border border-amber-400 flex items-center justify-center">
              {/* Inner embossed stamp */}
              <div className="w-14 h-14 rounded-full border border-amber-300/30 flex flex-col items-center justify-center text-amber-100">
                <Award className="h-7 w-7 text-amber-100 drop-shadow-md animate-pulse" />
                <span className="text-[8px] font-bold tracking-widest uppercase mt-0.5 leading-none">VERIFIED</span>
              </div>
            </div>
          </div>

          {/* Signature Right */}
          <div className="w-40 text-center flex flex-col items-center">
            <div className="font-serif italic text-amber-900/80 text-lg leading-none mb-1 font-semibold select-none h-8 flex items-end">
              Anna Smirnova
            </div>
            <div className="w-full border-t border-slate-300 my-1" />
            <p className="text-[10px] text-slate-400 font-serif uppercase tracking-widest">
              Старший Методист
            </p>
          </div>
          
        </div>

        {/* Certificate Code Footer */}
        <div className="text-[10px] text-slate-400 font-mono tracking-wider w-full flex justify-between border-t border-slate-200/50 pt-4 mt-4 select-text z-10">
          <span>Lingue Pro Registry System</span>
          <span className="flex items-center gap-1 font-bold text-amber-800">
            <FileCheck className="h-3 w-3" />
            Код: {cert.certificate_code}
          </span>
        </div>

      </div>
    </div>
  );
}
