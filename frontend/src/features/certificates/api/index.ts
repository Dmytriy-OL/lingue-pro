import { useQuery } from "@tanstack/react-query";
import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError } from "@/shared/types/api";
import type { UserCertificate } from "@/features/certificates/types";

export const certificatesQueryKeys = {
  all: ["certificates"] as const,
  list: () => [...certificatesQueryKeys.all, "list"] as const,
  detail: (id: number | string) =>
    [...certificatesQueryKeys.all, "detail", id] as const,
  verify: (code: string) => [...certificatesQueryKeys.all, "verify", code] as const,
  course: (courseId: number | string) => [...certificatesQueryKeys.all, "course", courseId] as const,
};

export function useCourseCertificate(courseId: number | string | undefined) {
  return useQuery<UserCertificate, ApiError>({
    queryKey: certificatesQueryKeys.course(courseId ?? ""),
    queryFn: async () => {
      const { data } = await http.get<UserCertificate>(
        endpoints.courses.courseCertificate(courseId ?? "")
      );
      return data;
    },
    enabled: !!courseId,
  });
}

export function useMyCertificates() {
  return useQuery<UserCertificate[], ApiError>({
    queryKey: certificatesQueryKeys.list(),
    queryFn: async () => {
      const { data } = await http.get<UserCertificate[]>(endpoints.certificates.me);
      return data;
    },
  });
}

export function useVerifyCertificate(code: string | undefined) {
  return useQuery<UserCertificate, ApiError>({
    queryKey: certificatesQueryKeys.verify(code ?? ""),
    queryFn: async () => {
      const { data } = await http.get<UserCertificate>(endpoints.certificates.verify(code ?? ""));
      return data;
    },
    enabled: !!code,
  });
}
