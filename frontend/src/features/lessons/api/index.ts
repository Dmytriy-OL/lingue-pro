export const lessonsQueryKeys = {
  all: ["lessons"] as const,
  list: () => [...lessonsQueryKeys.all, "list"] as const,
  detail: (id: number | string) => [...lessonsQueryKeys.all, "detail", id] as const,
};
