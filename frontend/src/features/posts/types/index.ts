export interface PostAuthor {
  name: string | null;
  surname: string | null;
  profile_image_url: string | null;
  account_type: "student" | "teacher" | "admin";
}

export interface PostComment {
  id: number;
  post_id: number;
  created_by_user_id?: number | null;
  created_by_teacher_id?: number | null;
  text: string;
  created_at: string;
  author: PostAuthor;
}

export interface Post {
  id: number;
  title: string;
  text: string;
  created_at: string;
  created_by_user_id?: number | null;
  created_by_teacher_id?: number | null;
  media_url?: string | null;
  author?: PostAuthor | null;
  likes_count: number;
  is_liked: boolean;
  comments: PostComment[];
  tags: string[];
}

export interface CreatePostData {
  title: string;
  text: string;
  media_url?: string;
  tags?: string[];
}
