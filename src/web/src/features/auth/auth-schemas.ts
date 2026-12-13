import * as z from "zod"

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")

export const loginSchema = z.object({
  name: z.string(),
  email: z.string().email("Enter a valid email."),
  password: passwordSchema,
})

const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters.")

export const registerSchema = loginSchema.extend({
  name: nameSchema,
})

export const profileSchema = z.object({
  name: nameSchema,
})

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.confirmPassword === values.newPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
