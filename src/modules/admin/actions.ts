"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    throw new Error("Forbidden");
  }
  return session.user.id;
}

export async function setProfessionalVerification(
  professionalProfileId: string,
  status: "PENDING" | "APPROVED" | "REJECTED" | "NEEDS_MORE_INFO",
  note?: string,
) {
  const actorId = await requireAdmin();

  await prisma.$transaction([
    prisma.professionalProfile.update({
      where: { id: professionalProfileId },
      data: { verificationStatus: status },
    }),
    prisma.auditLog.create({
      data: {
        actorId,
        action: "PROFESSIONAL_VERIFICATION_UPDATED",
        objectType: "ProfessionalProfile",
        objectId: professionalProfileId,
        metadata: { status, note: note ?? null },
      },
    }),
  ]);

  revalidatePath("/admin");
}

export async function setReviewStatus(
  reviewId: string,
  status: "PUBLISHED" | "HIDDEN" | "REMOVED",
) {
  const actorId = await requireAdmin();
  await prisma.$transaction([
    prisma.review.update({
      where: { id: reviewId },
      data: { status },
    }),
    prisma.auditLog.create({
      data: {
        actorId,
        action: "REVIEW_STATUS_UPDATED",
        objectType: "Review",
        objectId: reviewId,
        metadata: { status },
      },
    }),
  ]);
  revalidatePath("/admin");
}
