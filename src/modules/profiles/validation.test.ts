import { describe, expect, it } from "vitest";

import {
  customerProfileSchema,
  phoneSchema,
  professionalProfileSchema,
  serviceAreaSchema,
} from "./validation";

describe("profile validation", () => {
  it("normalizes phone formatting", () => {
    expect(phoneSchema.parse("050-123-4567")).toBe("0501234567");
  });

  it("rejects a phone number with too few digits", () => {
    expect(phoneSchema.safeParse("123").success).toBe(false);
  });

  it("validates a customer profile", () => {
    expect(
      customerProfileSchema.safeParse({
        name: "לקוח לדוגמה",
        phone: "0501234567",
      }).success,
    ).toBe(true);
  });

  it("rejects negative years of experience", () => {
    expect(
      professionalProfileSchema.safeParse({
        businessName: "עסק לדוגמה",
        phone: "",
        whatsapp: "",
        yearsExperience: "-1",
      }).success,
    ).toBe(false);
  });

  it("requires a service region", () => {
    expect(serviceAreaSchema.safeParse({ region: "" }).success).toBe(false);
  });
});
