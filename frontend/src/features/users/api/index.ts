import { useQuery } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, Paginated } from "@/shared/types/api";
import type { PaginationParams } from "@/shared/types/common";

import type { User } from "@/features/users/types";

export const usersQueryKeys = {
  all: ["users"] as const,
  list: (params?: PaginationParams) => [...usersQueryKeys.all, "list", params] as const,
  detail: (id: number | string) => [...usersQueryKeys.all, "detail", id] as const,
};

export function useUsers(params?: PaginationParams) {
  return useQuery<Paginated<User>, ApiError>({
    queryKey: usersQueryKeys.list(params),
    queryFn: async () => {
      const { data } = await http.get<Paginated<User>>(endpoints.users.list, {
        params,
      });
      return data;
    },
  });
}
