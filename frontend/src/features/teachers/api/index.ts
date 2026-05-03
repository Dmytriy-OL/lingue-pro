import { useQuery } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, Paginated } from "@/shared/types/api";
import type { PaginationParams } from "@/shared/types/common";

import type { Teacher } from "@/features/teachers/types";

export const teachersQueryKeys = {
  all: ["teachers"] as const,
  list: (params?: PaginationParams) =>
    [...teachersQueryKeys.all, "list", params] as const,
  detail: (id: number | string) => [...teachersQueryKeys.all, "detail", id] as const,
};

export function useTeachers(params?: PaginationParams) {
  return useQuery<Paginated<Teacher>, ApiError>({
    queryKey: teachersQueryKeys.list(params),
    queryFn: async () => {
      const { data } = await http.get<Paginated<Teacher>>(endpoints.teachers.list, {
        params,
      });
      return data;
    },
  });
}
