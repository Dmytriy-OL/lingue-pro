export interface Certificate {
  id: number;
  title: string;
  description?: string | null;
  year_of_receipt: number;
  teacher_id: number;
}

export interface UserCertificate {
  certificate_code: string;
  awarded_at: string;
  course_id: number;
  course_title: string;
  course_level: string;
  user_name: string;
  course_certificate_url?: string | null;
}
