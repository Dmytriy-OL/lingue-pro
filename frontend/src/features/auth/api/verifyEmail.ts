import { useMutation } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, TokenResponse } from "@/shared/types/api";

import { useAuthStore } from "@/features/auth/store/authStore";

async function verifyEmail(token: string): Promise<TokenResponse> {
  const { data } = await http.get<TokenResponse>(endpoints.auth.verifyEmail, {
    params: { token },
  });
  return data;
}

export function useVerifyEmail() {
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation<TokenResponse, ApiError, string>({
    mutationFn: verifyEmail,
    onSuccess: (tokens) => {
      setSession({ tokens });
    },
  });
}
