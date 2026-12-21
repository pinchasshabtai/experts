import { describe, expect, it } from "vitest";

import { createServiceRequestSchema } from "./validation";

describe("service request validation", () => {
  it("accepts a complete request", () => {
    expect(
      createServiceRequestSchema.safeParse({
        title: "החלפת ברז",
        description: "נדרש החלפת ברז במטבח והמשך בדיקת נזילה.",
        city: "תל אביב",
        preferredDate: "2026-12-30",
      }).success,
    ).toBe(true);
  });

  it("rejects a short description", () => {
    expect(
      createServiceRequestSchema.safeParse({
        title: "תיקון",
        description: "קצר",
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid preferred date", () => {
    expect(
      createServiceRequestSchema.safeParse({
        title: "החלפת ברז",
        description: "נדרש החלפת ברז במטבח והמשך בדיקת נזילה.",
        preferredDate: "not-a-date",
      }).success,
    ).toBe(false);
  });
});
