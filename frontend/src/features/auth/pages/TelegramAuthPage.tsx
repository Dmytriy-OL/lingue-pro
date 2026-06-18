import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { http } from "@/shared/api/axios";
import { useAuthStore } from "@/features/auth/store/authStore";

export function TelegramAuthPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [status, setStatus] = useState<"connecting" | "success" | "error">("connecting");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function authenticate() {
      // 1. Check if Telegram WebApp is available and initData is present
      const tg = (window as any).Telegram?.WebApp;
      const initData = tg?.initData;

      if (!initData) {
        setStatus("error");
        setErrorMessage("Цю сторінку можна відкрити лише всередині Telegram.");
        return;
      }

      // Tell Telegram that the WebApp is ready and expand it
      try {
        tg.ready();
        tg.expand();
      } catch (e) {
        console.warn("Could not initialize Telegram WebApp SDK features", e);
      }

      try {
        // 2. Call backend Telegram auth endpoint
        const { data } = await http.post("/api/auth/telegram", {
          init_data: initData,
        });

        // 3. Save tokens to Zustand store
        setSession({ tokens: data });
        setStatus("success");

        // 4. Redirect to dashboard
        navigate("/dashboard", { replace: true });
      } catch (err: any) {
        console.error("Telegram authentication failed:", err);
        setStatus("error");
        setErrorMessage(
          err?.response?.data?.detail || 
          err?.message || 
          "Помилка авторизації в системі. Спробуйте пізніше."
        );
      }
    }

    authenticate();
  }, [navigate, setSession]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card/50 p-8 shadow-xl backdrop-blur-md text-center">
        {status === "connecting" && (
          <div className="flex flex-col items-center gap-6">
            <div className="relative flex h-20 w-20 items-center justify-center">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/20 opacity-75"></span>
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                <svg
                  className="h-8 w-8 animate-spin"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                Авторизація через Telegram
              </h2>
              <p className="text-sm text-muted-foreground">
                Встановлюємо безпечне з'єднання з сервером...
              </p>
            </div>
          </div>
        )}

        {status === "success" && (
          <div className="flex flex-col items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2.5}
                stroke="currentColor"
                className="h-8 w-8"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Вхід успішний!
            </h2>
            <p className="text-sm text-muted-foreground">Перенаправлення до панелі керування...</p>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2.5}
                stroke="currentColor"
                className="h-8 w-8"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                Помилка входу
              </h2>
              <p className="text-sm text-destructive font-medium px-4">
                {errorMessage}
              </p>
            </div>
            <button
              onClick={() => navigate("/login")}
              className="mt-2 inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90"
            >
              Перейти до звичайного входу
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
