import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().min(3, "Enter your email or username"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

const baseRegisterSchema = z.object({
  name: z.string().min(2, "Name is too short").max(50),
  surname: z.string().min(2, "Surname is too short").max(50),
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  accepted_terms: z.literal(true, {
    errorMap: () => ({ message: "You must accept the terms" }),
  }),
});

export const registerUserSchema = baseRegisterSchema;
export type RegisterUserFormValues = z.infer<typeof registerUserSchema>;

export const registerTeacherSchema = baseRegisterSchema.extend({
  is_adult: z.literal(true, {
    errorMap: () => ({ message: "You must confirm you are an adult" }),
  }),
});
export type RegisterTeacherFormValues = z.infer<typeof registerTeacherSchema>;
