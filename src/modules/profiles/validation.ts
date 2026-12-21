import { z } from "zod";

const normalizedPhone = z
  .string()
  .trim()
  .transform((value) => value.replace(/[^\d+]/g, ""));

export const phoneSchema = normalizedPhone.refine(
  (value) => value === "" || (/^\+?\d{9,15}$/.test(value)),
  "מספר טלפון חייב להכיל 9 עד 15 ספרות",
);

export const customerProfileSchema = z.object({
  name: z.string().trim().min(2, "יש להזין שם").max(80),
  phone: phoneSchema,
});

export const professionalProfileSchema = z.object({
  businessName: z.string().trim().min(2, "יש להזין שם עסק").max(120),
  description: z.string().trim().max(3000).optional(),
  phone: phoneSchema,
  whatsapp: phoneSchema,
  yearsExperience: z.coerce
    .number()
    .int()
    .min(0)
    .max(80),
  profileImageUrl: z
    .string()
    .trim()
    .max(2048)
    .refine((value) => value === "" || z.string().url().safeParse(value).success, "כתובת תמונה לא תקינה")
    .optional(),
  coverImageUrl: z
    .string()
    .trim()
    .max(2048)
    .refine((value) => value === "" || z.string().url().safeParse(value).success, "כתובת תמונה לא תקינה")
    .optional(),
  displayPhone: z.enum(["on"]).optional(),
  displayWhatsapp: z.enum(["on"]).optional(),
});

export const professionalServiceSchema = z.object({
  title: z.string().trim().min(2, "יש להזין שם שירות").max(120),
  description: z.string().trim().max(1000).optional(),
});

export const serviceAreaSchema = z.object({
  region: z.string().trim().min(2, "יש להזין אזור").max(120),
  city: z.string().trim().max(120).optional(),
});
