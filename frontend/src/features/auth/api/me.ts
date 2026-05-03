import { useQuery } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError } from "@/shared/types/api";

import { useAuthStore } from "@/features/auth/store/authStore";
import type { AuthUser } from "@/features/auth/types";

async function fetchMe(): Promise<AuthUser> {
  const { data } = await http.get<AuthUser>(endpoints.users.me);
  return data;
}

export const authQueryKeys = {
  all: ["auth"] as const,
  me: () => [...authQueryKeys.all, "me"] as const,
};

export function useCurrentUser() {
  const accessToken = useAuthStore((s) => s.accessToken);

  return useQuery<AuthUser, ApiError>({
    queryKey: authQueryKeys.me(),
    queryFn: fetchMe,
    enabled: Boolean(accessToken),
    staleTime: 60_000,
  });
}
