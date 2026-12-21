import { createHash } from "node:crypto";

export function hashProviderPayload(payload: string): string {
  return createHash("sha256").update(payload).digest("hex");
}
