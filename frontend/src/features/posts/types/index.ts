export interface Post {
  id: number;
  title: string;
  text: string;
  created_at: string;
  created_by_user_id?: number;
}
