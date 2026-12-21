import { describe, expect, it } from "vitest";

import {
  calculateCommissionAgorot,
  COMMISSION_RATE_BASIS_POINTS,
} from "./calculation";

describe("commission calculation", () => {
  it("calculates 5 percent", () => {
    expect(calculateCommissionAgorot(100000n)).toBe(5000n);
  });

  it("rounds half an agora up", () => {
    expect(calculateCommissionAgorot(5010n)).toBe(251n);
  });

  it("uses a 500 basis-point rate", () => {
    expect(COMMISSION_RATE_BASIS_POINTS).toBe(500);
  });
});
