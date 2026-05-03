export interface Lesson {
  id: number;
  title: string;
  course_id: number;
  order_index?: number;
  content?: string | null;
}
