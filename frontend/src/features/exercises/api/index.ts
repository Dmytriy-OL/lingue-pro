export const exercisesQueryKeys = {
  all: ["exercises"] as const,
  list: () => [...exercisesQueryKeys.all, "list"] as const,
  detail: (id: number | string) => [...exercisesQueryKeys.all, "detail", id] as const,
};
