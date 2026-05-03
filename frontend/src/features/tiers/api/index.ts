import { useQuery } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, Paginated } from "@/shared/types/api";

import type { Tier } from "@/features/tiers/types";

export const tiersQueryKeys = {
  all: ["tiers"] as const,
  list: () => [...tiersQueryKeys.all, "list"] as const,
};

export function useTiers() {
  return useQuery<Paginated<Tier>, ApiError>({
    queryKey: tiersQueryKeys.list(),
    queryFn: async () => {
      const { data } = await http.get<Paginated<Tier>>(endpoints.tiers.list);
      return data;
    },
  });
}
