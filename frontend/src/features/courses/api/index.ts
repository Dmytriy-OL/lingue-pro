import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, Paginated } from "@/shared/types/api";
import type { PaginationParams } from "@/shared/types/common";

import type {
  Course,
  CourseCreate,
  CourseUpdate,
} from "@/features/courses/types";

export const coursesQueryKeys = {
  all: ["courses"] as const,
  list: (params?: PaginationParams) =>
    [...coursesQueryKeys.all, "list", params] as const,
  detail: (id: number | string) => [...coursesQueryKeys.all, "detail", id] as const,
};

export function useCourses(params?: PaginationParams) {
  return useQuery<Paginated<Course>, ApiError>({
    queryKey: coursesQueryKeys.list(params),
    queryFn: async () => {
      const { data } = await http.get<Paginated<Course>>(endpoints.courses.list, {
        params,
      });
      return data;
    },
  });
}

export function useCourse(id: number | string) {
  return useQuery<Course, ApiError>({
    queryKey: coursesQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await http.get<Course>(endpoints.courses.byId(id));
      return data;
    },
    enabled: id !== undefined && id !== null && id !== "",
  });
}

export function useCreateCourse() {
  const qc = useQueryClient();

  return useMutation<Course, ApiError, CourseCreate>({
    mutationFn: async (payload) => {
      const { data } = await http.post<Course>(endpoints.courses.list, payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: coursesQueryKeys.all }),
  });
}

export function useUpdateCourse(id: number | string) {
  const qc = useQueryClient();

  return useMutation<Course, ApiError, CourseUpdate>({
    mutationFn: async (payload) => {
      const { data } = await http.patch<Course>(endpoints.courses.byId(id), payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: coursesQueryKeys.all });
      qc.invalidateQueries({ queryKey: coursesQueryKeys.detail(id) });
    },
  });
}

export function useDeleteCourse() {
  const qc = useQueryClient();

  return useMutation<void, ApiError, number | string>({
    mutationFn: async (id) => {
      await http.delete(endpoints.courses.byId(id));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: coursesQueryKeys.all }),
  });
}
