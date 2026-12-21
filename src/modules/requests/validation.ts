import { z } from "zod";

export const createServiceRequestSchema = z.object({
  title: z.string().trim().min(3, "יש להזין כותרת").max(160),
  description: z.string().trim().min(10, "יש לתאר את העבודה בפירוט").max(3000),
  region: z.string().trim().max(120).optional(),
  city: z.string().trim().max(120).optional(),
  preferredDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? new Date(`${value}T00:00:00.000Z`) : undefined))
    .refine((value) => value === undefined || !Number.isNaN(value.getTime()), "תאריך אינו תקין"),
});
