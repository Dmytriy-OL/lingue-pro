import { useQuery } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, Paginated } from "@/shared/types/api";
import type { PaginationParams } from "@/shared/types/common";

import type { Post } from "@/features/posts/types";

export const postsQueryKeys = {
  all: ["posts"] as const,
  list: (params?: PaginationParams) =>
    [...postsQueryKeys.all, "list", params] as const,
  detail: (id: number | string) => [...postsQueryKeys.all, "detail", id] as const,
};

export function usePosts(params?: PaginationParams) {
  return useQuery<Paginated<Post>, ApiError>({
    queryKey: postsQueryKeys.list(params),
    queryFn: async () => {
      const { data } = await http.get<Paginated<Post>>(endpoints.posts.list, {
        params,
      });
      return data;
    },
  });
}
