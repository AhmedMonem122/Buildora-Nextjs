import * as z from "zod";

export const emailSchema = z.email("invalidEmail");
export const passwordSchema = (t: (k: string) => string) =>
  z
    .string()
    .min(12, t("passwordTooShort"))
    .max(128, t("passwordTooLong"));

export function loginSchema(t: (k: string) => string) {
  return z.object({
    email: z.email(t("invalidEmail")),
    password: z.string().min(1, t("required")),
  });
}
export function registerSchema(t: (k: string) => string) {
  return z.object({
    firstName: z.string().min(1, t("required")),
    lastName: z.string().min(1, t("required")),
    email: z.email(t("invalidEmail")),
    password: passwordSchema(t),
  });
}
export function forgotSchema(t: (k: string) => string) {
  return z.object({ email: z.email(t("invalidEmail")) });
}
export function resetSchema(t: (k: string) => string) {
  return z
    .object({
      email: z.email(t("invalidEmail")),
      token: z.string().min(1, t("required")),
      newPassword: passwordSchema(t),
      confirm: z.string().min(1, t("required")),
    })
    .refine((v) => v.newPassword === v.confirm, {
      message: t("passwordMismatch"),
      path: ["confirm"],
    });
}
export function changePasswordSchema(t: (k: string) => string) {
  return z.object({
    currentPassword: z.string().min(1, t("required")),
    newPassword: passwordSchema(t),
  });
}
export type LoginInput = z.infer<ReturnType<typeof loginSchema>>;
export type RegisterInput = z.infer<ReturnType<typeof registerSchema>>;

export const phoneSchema = (t: (k: string) => string) =>
  z.string().optional().refine(
    (v) => !v || v.trim() === "" || /^\+[1-9]\d{1,14}$/.test(v),
    t("invalidPhone"),
  );
