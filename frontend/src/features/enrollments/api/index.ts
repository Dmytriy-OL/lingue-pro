import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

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

export function useUnenrollCourse() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, number>({
    mutationFn: async (courseId) => {
      await http.delete(endpoints.courses.enroll(courseId));
    },
    onMutate: async (courseId) => {
      await queryClient.cancelQueries({ queryKey: enrollmentsQueryKeys.all });

      queryClient.setQueriesData<Paginated<CourseEnrollment>>(
        { queryKey: enrollmentsQueryKeys.all },
        (oldData) => {
          if (!oldData || !oldData.data) return oldData;
          return {
            ...oldData,
            data: oldData.data.filter((enrollment) => enrollment.course_id !== courseId),
            total_count: Math.max(0, oldData.total_count - 1),
          };
        }
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: enrollmentsQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
