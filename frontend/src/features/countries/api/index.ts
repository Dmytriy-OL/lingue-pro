export const countriesQueryKeys = {
  all: ["countries"] as const,
  list: () => [...countriesQueryKeys.all, "list"] as const,
};
