export interface CourseCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string | null;
}

export interface CourseLearningOutcome {
  id: number;
  course_id: number;
  title: string;
  description?: string | null;
  position: number;
}

export interface Course {
  id: number;
  language_id: number;
  title: string;
  description: string;
  image_url?: string | null;
  certificate_url?: string | null;
  level: string;
  study_goal: string;
  status: string;
  estimated_hours: number;
  difficulty_score: number;
  price: number;
  is_premium: boolean;
  categories?: CourseCategory[];
  created_at?: string;
  updated_at?: string;
}

export interface ExercisePreview {
  id: number;
  title: string;
  prompt: string;
  exercise_type: string;
  content_type: string;
  audio_url?: string | null;
  video_url?: string | null;
  image_url?: string | null;
  options_json?: string | null;
  correct_answer?: string | null;
  explanation?: string | null;
  time_limit_seconds?: number | null;
  points: number;
  position: number;
  is_completed?: boolean;
}

export interface LessonPreview {
  id: number;
  course_id: number;
  unit_id?: number | null;
  title: string;
  objective: string;
  summary?: string | null;
  theory_text?: string | null;
  rules_text?: string | null;
  examples_text?: string | null;
  content_type: string;
  image_url?: string | null;
  video_url?: string | null;
  audio_url?: string | null;
  transcript?: string | null;
  materials_json?: string | null;
  position: number;
  xp_reward: number;
  exercises?: ExercisePreview[];
}

export interface CourseDetails extends Course {
  lessons: LessonPreview[];
  units?: CourseUnitPreview[];
  learning_outcomes?: CourseLearningOutcome[];
  user_total_xp?: number;
  is_enrolled?: boolean;
  progress_percent?: number;
  enrollment_status?: string | null;
}

export interface CourseUnitPreview {
  id: number;
  course_id: number;
  title: string;
  description?: string | null;
  position: number;
  is_locked?: boolean;
  is_completed?: boolean;
  lessons: LessonPreview[];
}

export interface ExerciseAttempt {
  id: number;
  user_id: number;
  exercise_id: number;
  answer?: string | null;
  is_correct?: boolean | null;
  score: number;
  awarded_xp?: number;
  user_total_xp?: number;
  time_spent_seconds?: number | null;
  created_at: string;
}

export interface CourseCatalogParams {
  page?: number;
  items_per_page?: number;
  language_id?: number;
  category_id?: number;
  level?: string;
  study_goal?: string;
  is_premium?: boolean;
  title_contains?: string;
  sort_by?: "newest" | "price_asc" | "price_desc" | "popular";
}

export interface CourseCreate {
  language_id: number;
  title: string;
  description: string;
  level: string;
  study_goal: string;
  status?: string;
  estimated_hours?: number;
  price?: number;
  is_premium?: boolean;
}

export type CourseUpdate = Partial<CourseCreate>;

export interface CourseFavorite {
  id: number;
  user_id: number;
  course_id: number;
  created_at: string;
  course: Course;
}
