export const certificatesQueryKeys = {
  all: ["certificates"] as const,
  list: () => [...certificatesQueryKeys.all, "list"] as const,
  detail: (id: number | string) =>
    [...certificatesQueryKeys.all, "detail", id] as const,
};
