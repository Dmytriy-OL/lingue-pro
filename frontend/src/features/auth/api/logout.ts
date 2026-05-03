import { useMutation } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError } from "@/shared/types/api";

import { useAuthStore } from "@/features/auth/store/authStore";

async function logout(): Promise<void> {
  try {
    await http.post(endpoints.auth.logout);
  } catch {
    // ignore: we always clear local state
  }
}

export function useLogout() {
  const clear = useAuthStore((s) => s.logout);

  return useMutation<void, ApiError, void>({
    mutationFn: logout,
    onSettled: () => {
      clear();
    },
  });
}
