export const enrollmentsQueryKeys = {
  all: ["enrollments"] as const,
  list: () => [...enrollmentsQueryKeys.all, "list"] as const,
  detail: (id: number | string) =>
    [...enrollmentsQueryKeys.all, "detail", id] as const,
};
