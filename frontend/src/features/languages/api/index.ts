export const languagesQueryKeys = {
  all: ["languages"] as const,
  list: () => [...languagesQueryKeys.all, "list"] as const,
};
