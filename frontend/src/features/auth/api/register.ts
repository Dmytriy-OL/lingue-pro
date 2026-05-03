import { useMutation } from "@tanstack/react-query";

import { http } from "@/shared/api/axios";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, MessageResponse } from "@/shared/types/api";

import type {
  RegisterTeacherPayload,
  RegisterUserPayload,
} from "@/features/auth/types";

async function registerUser(payload: RegisterUserPayload): Promise<MessageResponse> {
  const { data } = await http.post<MessageResponse>(endpoints.register.user, payload);
  return data;
}

async function registerTeacher(
  payload: RegisterTeacherPayload,
): Promise<MessageResponse> {
  const { data } = await http.post<MessageResponse>(
    endpoints.register.teacher,
    payload,
  );
  return data;
}

export function useRegisterUser() {
  return useMutation<MessageResponse, ApiError, RegisterUserPayload>({
    mutationFn: registerUser,
  });
}

export function useRegisterTeacher() {
  return useMutation<MessageResponse, ApiError, RegisterTeacherPayload>({
    mutationFn: registerTeacher,
  });
}
