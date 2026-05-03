export interface Teacher {
  id: number;
  email: string;
  name: string | null;
  surname: string | null;
  profile_image_url?: string | null;
  country_id?: number | null;
  price?: number | null;
}
