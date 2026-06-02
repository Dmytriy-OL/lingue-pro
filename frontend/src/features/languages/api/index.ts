import { useQuery } from "@tanstack/react-query";
import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError } from "@/shared/types/api";
import type { Language } from "@/features/languages/types";

export const languagesQueryKeys = {
  all: ["languages"] as const,
  list: () => [...languagesQueryKeys.all, "list"] as const,
};

export function useLanguages() {
  return useQuery<Language[], ApiError>({
    queryKey: languagesQueryKeys.list(),
    queryFn: async () => {
      const { data } = await http.get<Language[]>(endpoints.courses.languages);
      return data;
    },
  });
}
