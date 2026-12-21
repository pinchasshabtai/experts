import { z } from "zod";

export const quoteSchema = z.object({
  amountIls: z
    .string()
    .trim()
    .regex(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/, "יש להזין סכום תקין בשקלים"),
  description: z.string().trim().min(3, "יש להזין תיאור").max(2000),
  workDetails: z.string().trim().max(3000).optional(),
  notes: z.string().trim().max(2000).optional(),
  terms: z.string().trim().max(2000).optional(),
  validUntil: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "יש להזין תוקף תקין"),
});

export function parseAmountAgorot(amountIls: string): bigint {
  const [whole, fraction = ""] = amountIls.split(".");
  const fractionPadded = fraction.padEnd(2, "0").slice(0, 2);
  return BigInt(whole) * 100n + BigInt(fractionPadded);
}
