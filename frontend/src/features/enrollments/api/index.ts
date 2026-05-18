import { useQuery } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, Paginated } from "@/shared/types/api";
import type { PaginationParams } from "@/shared/types/common";

import type { CourseEnrollment } from "@/features/enrollments/types";

export const enrollmentsQueryKeys = {
  all: ["enrollments"] as const,
  list: (params?: PaginationParams) => [...enrollmentsQueryKeys.all, "list", params] as const,
  detail: (id: number | string) =>
    [...enrollmentsQueryKeys.all, "detail", id] as const,
};

export function useMyEnrollments(params?: PaginationParams) {
  return useQuery<Paginated<CourseEnrollment>, ApiError>({
    queryKey: enrollmentsQueryKeys.list(params),
    queryFn: async () => {
      const { data } = await http.get<Paginated<CourseEnrollment>>(endpoints.courses.meEnrollments, {
        params,
      });
      return data;
    },
  });
}
