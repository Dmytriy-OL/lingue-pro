import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useVerifyEmail } from "@/features/auth/api/verifyEmail";

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const verifyEmail = useVerifyEmail();

  useEffect(() => {
    if (!token) return;

    verifyEmail.mutate(token, {
      onSuccess: () => {
        navigate("/dashboard", { replace: true });
      },
    });
  }, [navigate, token, verifyEmail]);

  if (!token) {
    return (
      <div className="flex w-full max-w-md flex-col gap-4 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Invalid verification link</h1>
        <p className="text-sm text-muted-foreground">
          The email token is missing. Please open the full link from your mailbox.
        </p>
        <Link to="/login" className="text-sm underline">
          Back to login
        </Link>
      </div>
    );
  }

  if (verifyEmail.isPending) {
    return (
      <div className="flex w-full max-w-md flex-col gap-3 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Confirming your email…</h1>
        <p className="text-sm text-muted-foreground">
          Please wait. You will be redirected automatically.
        </p>
      </div>
    );
  }

  if (verifyEmail.isError) {
    return (
      <div className="flex w-full max-w-md flex-col gap-4 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Verification failed</h1>
        <p className="text-sm text-muted-foreground">
          {verifyEmail.error.message}
        </p>
        <p className="text-xs text-muted-foreground">
          If this token has expired, request a new verification email and try again.
        </p>
        <Link to="/login" className="text-sm underline">
          Go to login
        </Link>
      </div>
    );
  }

  return null;
}
