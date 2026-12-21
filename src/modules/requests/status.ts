import type { ServiceRequestStatus } from "@/generated/prisma/client";

export function canProfessionalTransition(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus,
): boolean {
  const allowed: Partial<Record<ServiceRequestStatus, readonly ServiceRequestStatus[]>> = {
    NEW: ["VIEWED", "CONTACTED", "CLOSED"],
    VIEWED: ["CONTACT_REVEAL", "CONTACTED", "QUOTE_SENT", "REJECTED", "CLOSED"],
    CONTACT_REVEAL: ["CONTACTED", "QUOTE_SENT", "REJECTED", "CLOSED"],
    CONTACTED: ["QUOTE_SENT", "REJECTED", "CLOSED"],
    QUOTE_SENT: ["CLOSED", "REJECTED"],
    ACCEPTED: ["CONVERTED_TO_TRANSACTION", "CLOSED"],
  };

  return allowed[from]?.includes(to) ?? false;
}

export function canCustomerTransition(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus,
): boolean {
  const allowed: Partial<Record<ServiceRequestStatus, readonly ServiceRequestStatus[]>> = {
    NEW: ["CLOSED", "REJECTED"],
    VIEWED: ["CLOSED", "REJECTED"],
    CONTACT_REVEAL: ["CLOSED", "REJECTED"],
    CONTACTED: ["CLOSED", "REJECTED"],
    QUOTE_SENT: ["ACCEPTED", "REJECTED", "CLOSED"],
  };

  return allowed[from]?.includes(to) ?? false;
}
