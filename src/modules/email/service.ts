import { createHash } from "node:crypto";

import { prisma } from "@/lib/db/prisma";

export type EmailInput = {
  recipientEmail: string;
  subject: string;
  htmlBody: string;
  templateKey?: string;
  dedupeKey?: string;
};

export async function queueEmail(input: EmailInput) {
  const dedupeKey =
    input.dedupeKey ??
    createHash("sha256")
      .update(`${input.recipientEmail}:${input.templateKey ?? ""}:${input.subject}`)
      .digest("hex");

  return prisma.emailLog.upsert({
    where: { dedupeKey },
    create: {
      recipientEmail: input.recipientEmail,
      subject: input.subject,
      templateKey: input.templateKey,
      status: "QUEUED",
      dedupeKey,
    },
    update: {},
  });
}
