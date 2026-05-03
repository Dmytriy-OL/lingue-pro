import { useQuery } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError } from "@/shared/types/api";

import type { TaskJob } from "@/features/tasks/types";

export const tasksQueryKeys = {
  all: ["tasks"] as const,
  detail: (id: string) => [...tasksQueryKeys.all, "detail", id] as const,
};

export function useTask(id: string) {
  return useQuery<TaskJob, ApiError>({
    queryKey: tasksQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await http.get<TaskJob>(endpoints.tasks.byId(id));
      return data;
    },
    enabled: Boolean(id),
    refetchInterval: (query) =>
      query.state.data?.status === "complete" ? false : 2_000,
  });
}
