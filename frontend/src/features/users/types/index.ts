export interface User {
  id: number;
  email: string;
  name: string | null;
  surname: string | null;
  profile_image_url: string;
  tier_id: number | null;
  total_xp: number;
  is_superuser?: boolean;
  friendship_status?: string;
}


export interface Friend extends User {
  friendship_id: number;
  friendship_status: string;
  friends_since: string;
}

export interface UserUpdate {
  name?: string | null;
  surname?: string | null;
}
