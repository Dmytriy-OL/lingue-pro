import type { TokenResponse } from "@/shared/types/api";
import type { Role } from "@/shared/types/common";

export type { TokenResponse };

export interface AuthUser {
  id: number;
  email: string;
  name?: string | null;
  surname?: string | null;
  profile_image_url?: string | null;
  tier_id?: number | null;
  role?: Role;
  total_xp?: number;
  level?: number;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterUserPayload {
  name: string;
  surname: string;
  email: string;
  password: string;
  accepted_terms: boolean;
}

export interface RegisterTeacherPayload extends RegisterUserPayload {
  is_adult: boolean;
}
