import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, MessageResponse, Paginated } from "@/shared/types/api";
import type { PaginationParams } from "@/shared/types/common";

import type {
  Course,
  CourseCatalogParams,
  CourseCategory,
  CourseCreate,
  CourseDetails,
  ExerciseAttempt,
  CourseUpdate,
} from "@/features/courses/types";

export const coursesQueryKeys = {
  all: ["courses"] as const,
  list: (params?: PaginationParams) =>
    [...coursesQueryKeys.all, "list", params] as const,
  catalog: (params?: CourseCatalogParams) =>
    [...coursesQueryKeys.all, "catalog", params] as const,
  categories: () => [...coursesQueryKeys.all, "categories"] as const,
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
  return useQuery<CourseDetails, ApiError>({
    queryKey: coursesQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await http.get<CourseDetails>(endpoints.courses.details(id));
      return data;
    },
    enabled: id !== undefined && id !== null && id !== "",
  });
}

export function useSubmitExerciseAttempt(courseId: number | string) {
  const qc = useQueryClient();

  return useMutation<ExerciseAttempt, ApiError, { exerciseId: number | string; answer?: string | null; time_spent_seconds?: number | null }>({
    mutationFn: async ({ exerciseId, answer, time_spent_seconds }) => {
      const { data } = await http.post<ExerciseAttempt>(endpoints.courses.exerciseAttempt(exerciseId), {
        answer,
        time_spent_seconds,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: coursesQueryKeys.detail(courseId) });
      qc.invalidateQueries({ queryKey: coursesQueryKeys.all });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["auth"] });
    },
  });
}

export function useCoursesCatalog(params?: CourseCatalogParams) {
  return useQuery<Paginated<Course>, ApiError>({
    queryKey: coursesQueryKeys.catalog(params),
    queryFn: async () => {
      const { data } = await http.get<Paginated<Course>>(endpoints.courses.catalog, {
        params,
      });
      return data;
    },
  });
}

export function useCourseCategories() {
  return useQuery<CourseCategory[], ApiError>({
    queryKey: coursesQueryKeys.categories(),
    queryFn: async () => {
      const { data } = await http.get<CourseCategory[]>(endpoints.courses.categories);
      return data;
    },
  });
}

export function useEnrollCourse() {
  const qc = useQueryClient();

  return useMutation<MessageResponse, ApiError, number | string>({
    mutationFn: async (id) => {
      const { data } = await http.post<MessageResponse>(endpoints.courses.enroll(id));
      return data;
    },
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: coursesQueryKeys.all });
      qc.invalidateQueries({ queryKey: coursesQueryKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ["enrollments"] });
    },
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

export function useUploadCourseImage(id: number | string) {
  const qc = useQueryClient();

  return useMutation<{ message: string; image_url: string }, ApiError, File>({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await http.post<{ message: string; image_url: string }>(
        endpoints.courses.image(id),
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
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
