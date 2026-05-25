export interface User {
  id: number;
  email: string;
  name: string | null;
  surname: string | null;
  profile_image_url: string;
  tier_id: number | null;
  total_xp: number;
  is_superuser?: boolean;
}

export interface UserUpdate {
  name?: string | null;
  surname?: string | null;
}
