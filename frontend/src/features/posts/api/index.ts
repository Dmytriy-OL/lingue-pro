import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, Paginated } from "@/shared/types/api";
import type { PaginationParams } from "@/shared/types/common";

import type { CreatePostData, Post, PostComment } from "@/features/posts/types";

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

export function useCreatePost() {
  const qc = useQueryClient();

  return useMutation<Post, ApiError, CreatePostData>({
    mutationFn: async (payload) => {
      const { data } = await http.post<Post>(endpoints.posts.list, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: postsQueryKeys.all });
    },
  });
}

export function useDeletePost() {
  const qc = useQueryClient();

  return useMutation<unknown, ApiError, number>({
    mutationFn: async (id) => {
      const { data } = await http.delete(endpoints.posts.byId(id));
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: postsQueryKeys.all });
    },
  });
}

export function useLikePost() {
  const qc = useQueryClient();

  return useMutation<{ liked: boolean; likes_count: number }, ApiError, number>({
    mutationFn: async (postId) => {
      const { data } = await http.post(`${endpoints.posts.list}/${postId}/like`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: postsQueryKeys.all });
    },
  });
}

export function useCreateComment() {
  const qc = useQueryClient();

  return useMutation<PostComment, ApiError, { postId: number; text: string }>({
    mutationFn: async ({ postId, text }) => {
      const { data } = await http.post<PostComment>(`${endpoints.posts.list}/${postId}/comments`, { text });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: postsQueryKeys.all });
    },
  });
}

export function useUpdatePostTags() {
  const qc = useQueryClient();

  return useMutation<{ message: string; tags: string[] }, ApiError, { postId: number; tags: string[] }>({
    mutationFn: async ({ postId, tags }) => {
      const { data } = await http.put<{ message: string; tags: string[] }>(`${endpoints.posts.list}/${postId}/tags`, tags);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: postsQueryKeys.all });
    },
  });
}
