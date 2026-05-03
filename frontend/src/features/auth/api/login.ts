import { useMutation } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, TokenResponse } from "@/shared/types/api";

import { useAuthStore } from "@/features/auth/store/authStore";
import type { LoginPayload } from "@/features/auth/types";

async function login({ username, password }: LoginPayload): Promise<TokenResponse> {
  const body = new URLSearchParams();
  body.append("username", username);
  body.append("password", password);
  body.append("grant_type", "password");

  const { data } = await http.post<TokenResponse>(endpoints.auth.login, body, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  return data;
}

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation<TokenResponse, ApiError, LoginPayload>({
    mutationFn: login,
    onSuccess: (tokens) => {
      setSession({ tokens });
    },
  });
}
