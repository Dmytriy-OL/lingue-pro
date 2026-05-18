import { useQuery } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError } from "@/shared/types/api";

export interface DashboardStats {
  total_xp: number;
  level: number;
  xp_current_level: number;
  xp_next_level: number;
  xp_progress_percent: number;
  completed_exercises: number;
  total_attempts: number;
  enrolled_courses: number;
  completed_courses: number;
  average_course_progress: number;
  latest_course_id?: number | null;
  latest_course_title?: string | null;
  latest_course_progress: number;
}

export const dashboardQueryKeys = {
  all: ["dashboard"] as const,
  stats: () => [...dashboardQueryKeys.all, "stats"] as const,
};

export function useDashboardStats() {
  return useQuery<DashboardStats, ApiError>({
    queryKey: dashboardQueryKeys.stats(),
    queryFn: async () => {
      const { data } = await http.get<DashboardStats>(endpoints.users.dashboardStats);
      return data;
    },
  });
}
