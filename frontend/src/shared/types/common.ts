export type Nullable<T> = T | null;
export type Maybe<T> = T | null | undefined;

export type Role = "student" | "teacher" | "admin";

export interface IdParams {
  id: number | string;
}

export interface PaginationParams {
  page?: number;
  items_per_page?: number;
}
