import { describe, expect, it } from "vitest";

import { parseAmountAgorot, quoteSchema } from "./validation";

describe("quote validation", () => {
  it("converts ILS to agorot", () => {
    expect(parseAmountAgorot("123.45")).toBe(12345n);
    expect(parseAmountAgorot("100")).toBe(10000n);
  });

  it("validates a quote", () => {
    expect(
      quoteSchema.safeParse({
        amountIls: "250.5",
        description: "שירות תיקון",
        validUntil: "2026-12-31",
      }).success,
    ).toBe(true);
  });

  it("rejects negative or malformed amounts", () => {
    expect(
      quoteSchema.safeParse({
        amountIls: "-100",
        description: "שירות",
        validUntil: "2026-12-31",
      }).success,
    ).toBe(false);
  });
});
