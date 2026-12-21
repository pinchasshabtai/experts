import { z } from "zod";

export const transactionAmountSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/, "יש להזין סכום תקין בשקלים");

export function parseTransactionAmountAgorot(amountIls: string): bigint {
  const [whole, fraction = ""] = amountIls.split(".");
  const fractionPadded = fraction.padEnd(2, "0").slice(0, 2);
  return BigInt(whole) * 100n + BigInt(fractionPadded);
}

export const disputeSchema = z.object({
  reason: z.string().trim().min(10, "יש להסביר את המחלוקת").max(3000),
});
