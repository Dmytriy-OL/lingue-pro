import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";

import { env } from "@/shared/config/env";
import { endpoints } from "@/shared/api/endpoints";
import type { ApiError, TokenResponse } from "@/shared/types/api";

type RetryableRequest = InternalAxiosRequestConfig & { _retry?: boolean };

type AuthBridge = {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  setTokens: (tokens: Pick<TokenResponse, "access_token" | "refresh_token">) => void;
  clear: () => void;
};

let authBridge: AuthBridge | null = null;

/**
 * Connect the auth store to the axios instance.
 * Called once during app bootstrap (see `@/app/providers`) to avoid a
 * circular import between the store and the http client.
 */
export function registerAuthBridge(bridge: AuthBridge): void {
  authBridge = bridge;
}

export const http: AxiosInstance = axios.create({
  baseURL: env.VITE_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    "Cache-Control": "no-cache, no-store, must-revalidate",
    Pragma: "no-cache",
    Expires: "0",
  },
  timeout: 20_000,
});

http.interceptors.request.use((config) => {
  const token = authBridge?.getAccessToken();
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = authBridge?.getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await axios.post<TokenResponse>(
      `${env.VITE_API_URL}${endpoints.auth.refresh}`,
      { refresh_token: refreshToken },
      { withCredentials: true },
    );
    authBridge?.setTokens({
      access_token: response.data.access_token,
      refresh_token: response.data.refresh_token,
    });
    return response.data.access_token;
  } catch {
    authBridge?.clear();
    return null;
  }
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableRequest | undefined;

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      original.url !== endpoints.auth.login &&
      original.url !== endpoints.auth.refresh
    ) {
      original._retry = true;

      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });

      const newToken = await refreshPromise;
      if (newToken) {
        original.headers.set("Authorization", `Bearer ${newToken}`);
        return http.request(original);
      }
    }

    return Promise.reject(toApiError(error));
  },
);

export function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data as
      | { detail?: ApiError["detail"]; message?: string }
      | undefined;

    const message =
      (typeof data?.detail === "string" && data.detail) ||
      data?.message ||
      error.message ||
      "Request failed";

    return { status, message, detail: data?.detail };
  }

  return {
    status: 0,
    message: error instanceof Error ? error.message : "Unknown error",
  };
}

export type RequestConfig = AxiosRequestConfig;
