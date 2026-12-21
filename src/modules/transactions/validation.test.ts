import { describe, expect, it } from "vitest";

import {
  disputeSchema,
  parseTransactionAmountAgorot,
  transactionAmountSchema,
} from "./validation";

describe("transaction validation", () => {
  it("converts the final payment to agorot", () => {
    expect(parseTransactionAmountAgorot("950.75")).toBe(95075n);
  });

  it("rejects malformed payment amounts", () => {
    expect(transactionAmountSchema.safeParse("-1").success).toBe(false);
  });

  it("requires a sufficiently detailed dispute", () => {
    expect(
      disputeSchema.safeParse({
        reason: "הסכום אינו תואם את העבודה שהושלמה",
      }).success,
    ).toBe(true);
  });
});
