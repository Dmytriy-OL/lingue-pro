export interface Course {
  id: number;
  title: string;
  description?: string | null;
  teacher_id?: number | null;
  language_id?: number | null;
  price?: number | null;
  created_at?: string;
}

export interface CourseCreate {
  title: string;
  description?: string | null;
  language_id?: number | null;
  price?: number | null;
}

export type CourseUpdate = Partial<CourseCreate>;
