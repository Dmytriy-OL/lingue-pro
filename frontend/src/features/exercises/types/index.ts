export interface Exercise {
  id: number;
  lesson_id: number;
  title: string;
  type?: string;
  payload?: Record<string, unknown>;
}
