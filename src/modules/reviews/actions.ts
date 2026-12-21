"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().max(2000).optional(),
});

export async function submitVerifiedReview(
  transactionId: string,
  formData: FormData,
) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "CUSTOMER") {
    throw new Error("Forbidden");
  }

  const parsed = reviewSchema.safeParse({
    rating: formData.get("rating"),
    text: formData.get("text") || undefined,
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "נתוני הביקורת אינם תקינים");
  }

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (
    !transaction ||
    transaction.customerId !== session.user.id ||
    transaction.status !== "COMPLETED"
  ) {
    throw new Error("ביקורת אפשרית רק לעסקה שהושלמה ואושרה");
  }

  await prisma.$transaction(async (tx) => {
    const professionalProfile = await tx.professionalProfile.findUnique({
      where: { id: transaction.professionalProfileId },
      select: { userId: true },
    });
    await tx.review.upsert({
      where: { transactionId },
      create: {
        transactionId,
        customerId: session.user.id,
        professionalProfileId: transaction.professionalProfileId,
        rating: parsed.data.rating,
        text: parsed.data.text || null,
        status: "PUBLISHED",
      },
      update: {
        rating: parsed.data.rating,
        text: parsed.data.text || null,
        status: "PUBLISHED",
      },
    });
    await tx.notification.create({
      data: {
        userId: professionalProfile?.userId ?? transaction.professionalProfileId,
        type: "REVIEW_RECEIVED",
        title: "ביקורת חדשה התקבלה",
        body: "לקוח כתב ביקורת על עבודה שהושלמה.",
        link: `/dashboard/leads`,
        dedupeKey: `review:${transactionId}`,
      },
    });
  });

  revalidatePath(`/dashboard/requests/${transaction.serviceRequestId}`);
  revalidatePath("/dashboard/leads");
}
