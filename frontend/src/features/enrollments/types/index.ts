import type { Course } from "@/features/courses/types";

export interface CourseEnrollment {
  id: number;
  user_id: number;
  course_id: number;
  status: string;
  progress_percent: number;
  created_at: string;
  updated_at?: string | null;
  course: Course;
}
