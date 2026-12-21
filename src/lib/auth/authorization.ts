import type { UserRole } from "@/generated/prisma/client";

export function hasAllowedRole(
  role: UserRole | null | undefined,
  allowedRoles: readonly UserRole[],
): role is UserRole {
  return role !== null && role !== undefined && allowedRoles.includes(role);
}
