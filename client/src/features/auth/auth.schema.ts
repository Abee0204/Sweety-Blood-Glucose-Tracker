import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters.")
  .max(72, "Password cannot exceed 72 characters.")
  .refine(
    (password) => new TextEncoder().encode(password).length <= 72,
    "Password cannot exceed 72 bytes.",
  );

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(50, "Name cannot exceed 50 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export type SignupInput = z.output<typeof signupSchema>;
export type LoginInput = z.output<typeof loginSchema>;

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(50, "Name cannot exceed 50 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
});

export const changePasswordFormSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: passwordSchema,
  confirmPassword: z.string().min(1, "Please confirm your new password."),
}).refine((input) => input.newPassword === input.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});

export type UpdateProfileInput = z.output<typeof updateProfileSchema>;
export type ChangePasswordFormInput = z.output<typeof changePasswordFormSchema>;
export type ChangePasswordInput = Omit<ChangePasswordFormInput, "confirmPassword">;
