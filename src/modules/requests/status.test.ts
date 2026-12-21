import { describe, expect, it } from "vitest";

import { canCustomerTransition, canProfessionalTransition } from "./status";

describe("service request status transitions", () => {
  it("allows a professional to view a new request", () => {
    expect(canProfessionalTransition("NEW", "VIEWED")).toBe(true);
  });

  it("allows a customer to accept a sent quote", () => {
    expect(canCustomerTransition("QUOTE_SENT", "ACCEPTED")).toBe(true);
  });

  it("rejects an illegal professional transition", () => {
    expect(canProfessionalTransition("NEW", "CONVERTED_TO_TRANSACTION")).toBe(false);
  });

  it("does not allow a customer to convert a request to a transaction", () => {
    expect(canCustomerTransition("QUOTE_SENT", "CONVERTED_TO_TRANSACTION")).toBe(false);
  });
});
