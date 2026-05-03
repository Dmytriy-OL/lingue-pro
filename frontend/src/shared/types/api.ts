export interface Paginated<T> {
  data: T[];
  total_count: number;
  has_more: boolean;
  page: number;
  items_per_page: number;
}

export interface MessageResponse {
  message: string;
}

export interface ProblemDetail {
  detail: string | { msg: string; type?: string; loc?: (string | number)[] }[];
}

export interface ApiError {
  status: number;
  message: string;
  detail?: ProblemDetail["detail"];
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer" | string;
}
