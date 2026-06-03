import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { authQueryKeys } from "@/features/auth/api/me";
import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, Paginated } from "@/shared/types/api";

import type { Tier, TierPurchaseResponse, TierSubscription } from "@/features/tiers/types";

export const tiersQueryKeys = {
  all: ["tiers"] as const,
  list: () => [...tiersQueryKeys.all, "list"] as const,
  mySubscription: () => [...tiersQueryKeys.all, "my-subscription"] as const,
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

export function usePurchaseTier() {
  const queryClient = useQueryClient();

  return useMutation<TierPurchaseResponse, ApiError, string>({
    mutationFn: async (name) => {
      const { data } = await http.post<TierPurchaseResponse>(endpoints.tiers.purchase(name), {
        payment_method: "mock_card",
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authQueryKeys.me() });
      queryClient.invalidateQueries({ queryKey: tiersQueryKeys.list() });
      queryClient.invalidateQueries({ queryKey: tiersQueryKeys.mySubscription() });
    },
  });
}

export function useMyTierSubscription() {
  return useQuery<TierSubscription | null, ApiError>({
    queryKey: tiersQueryKeys.mySubscription(),
    queryFn: async () => {
      const { data } = await http.get<TierSubscription | null>(endpoints.tiers.mySubscription);
      return data;
    },
  });
}

export function useCancelTierSubscription() {
  const queryClient = useQueryClient();

  return useMutation<TierSubscription, ApiError, void>({
    mutationFn: async () => {
      const { data } = await http.post<TierSubscription>(endpoints.tiers.cancel);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authQueryKeys.me() });
      queryClient.invalidateQueries({ queryKey: tiersQueryKeys.list() });
      queryClient.invalidateQueries({ queryKey: tiersQueryKeys.mySubscription() });
    },
  });
}
