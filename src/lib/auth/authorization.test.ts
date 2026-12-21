import { describe, expect, it } from "vitest";

import { hasAllowedRole } from "./authorization";

describe("hasAllowedRole", () => {
  it("allows an explicitly permitted role", () => {
    expect(hasAllowedRole("ADMIN", ["ADMIN"])).toBe(true);
  });

  it("rejects a role outside the allowed roles", () => {
    expect(hasAllowedRole("CUSTOMER", ["ADMIN"])).toBe(false);
  });

  it("rejects users who have not chosen a role", () => {
    expect(hasAllowedRole(null, ["CUSTOMER", "PROFESSIONAL"])).toBe(false);
  });
});
