import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import { useAuthStore } from "@/features/auth/store/authStore";

export function GoogleLoginButton() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const buttonRef = useRef<HTMLDivElement>(null);
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { mutate, isPending } = useMutation({
    mutationFn: async (credential: string) => {
      const { data } = await http.post(endpoints.auth.google, { credential });
      return data;
    },
    onSuccess: (data) => {
      setSession({ tokens: data });
      navigate("/dashboard", { replace: true });
    },
    onError: (err: any) => {
      console.error("Google authentication error:", err);
      setErrorMsg(err?.response?.data?.detail || err?.message || "Google authentication failed");
    },
  });

  useEffect(() => {
    // Check if script is loaded
    const checkGoogleScript = () => {
      if (window.google?.accounts?.id) {
        setIsScriptLoaded(true);
        return true;
      }
      return false;
    };

    if (checkGoogleScript()) return;

    // Retry every 200ms up to 10 times in case it is still loading async
    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      if (checkGoogleScript() || attempts >= 10) {
        clearInterval(interval);
      }
    }, 200);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isScriptLoaded) return;

    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!googleClientId) {
      console.warn("VITE_GOOGLE_CLIENT_ID is not configured");
      return;
    }

    try {
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response: any) => {
          if (response.credential) {
            mutate(response.credential);
          }
        },
      });

      if (buttonRef.current) {
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: "outline",
          size: "large",
          width: "368", // Matches the width of the form buttons (approx max-w-md / 24rem)
          text: "continue_with",
          shape: "rectangular",
        });
      }
    } catch (err) {
      console.error("Failed to initialize Google Sign-in:", err);
    }
  }, [isScriptLoaded, mutate]);

  return (
    <div className="flex w-full flex-col items-center gap-2">
      {isPending ? (
        <div className="flex h-10 w-full items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium">
          <svg
            className="mr-2 h-4 w-4 animate-spin text-muted-foreground"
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
          Signing in with Google…
        </div>
      ) : (
        <div ref={buttonRef} className="w-full flex justify-center" />
      )}
      {errorMsg && <p className="text-xs text-destructive">{errorMsg}</p>}
    </div>
  );
}
