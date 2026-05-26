import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, Paginated } from "@/shared/types/api";
import type { PaginationParams } from "@/shared/types/common";

import type { Friend, User } from "@/features/users/types";

type UsersParams = PaginationParams & {
  search?: string;
};

export const usersQueryKeys = {
  all: ["users"] as const,
  list: (params?: UsersParams) => [...usersQueryKeys.all, "list", params] as const,
  friends: () => [...usersQueryKeys.all, "friends"] as const,
  friendRequests: () => [...usersQueryKeys.all, "friendRequests"] as const,
  detail: (id: number | string) => [...usersQueryKeys.all, "detail", id] as const,
};

export function useUsers(params?: UsersParams) {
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

export function useFriends() {
  return useQuery<Friend[], ApiError>({
    queryKey: usersQueryKeys.friends(),
    queryFn: async () => {
      const { data } = await http.get<Friend[]>(endpoints.users.friends);
      return data;
    },
  });
}

export function useFriendRequests() {
  return useQuery<Friend[], ApiError>({
    queryKey: usersQueryKeys.friendRequests(),
    queryFn: async () => {
      const { data } = await http.get<Friend[]>(endpoints.users.friendRequests);
      return data;
    },
  });
}

export function useAddFriend() {
  const qc = useQueryClient();

  return useMutation<unknown, ApiError, number>({
    mutationFn: async (id) => {
      const { data } = await http.post(endpoints.users.addFriend(id));
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: usersQueryKeys.all });
    },
  });
}

export function useRemoveFriend() {
  const qc = useQueryClient();

  return useMutation<unknown, ApiError, number>({
    mutationFn: async (id) => {
      const { data } = await http.delete(endpoints.users.removeFriend(id));
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: usersQueryKeys.all });
    },
  });
}
