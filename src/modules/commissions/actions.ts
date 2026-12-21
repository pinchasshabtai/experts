"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { calculateCommissionAgorot } from "./calculation";

export async function ensureCommissionForCompletedTransaction(
  transactionId: string,
) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Forbidden");
  }

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (!transaction || transaction.status !== "COMPLETED") {
    throw new Error("עסקה אינה מאושרת כהושלמה");
  }
  if (transaction.finalAmountAgorot === null) {
    throw new Error("סכום העסקה הסופי חסר");
  }

  const existing = await prisma.commission.findUnique({
    where: { transactionId },
  });
  if (existing) {
    return existing.id;
  }

  const commissionAmount =
    calculateCommissionAgorot(transaction.finalAmountAgorot);
  const dueAt = new Date();
  dueAt.setUTCDate(dueAt.getUTCDate() + 14);

  const commission = await prisma.commission.create({
    data: {
      transactionId,
      professionalProfileId: transaction.professionalProfileId,
      transactionAmountAgorot: transaction.finalAmountAgorot,
      commissionRateBasisPoints: 500,
      commissionAmountAgorot: commissionAmount,
      dueAt,
      status: "OPEN",
      idempotencyKey: `commission:${transactionId}`,
    },
  });

  revalidatePath("/dashboard/commissions");
  revalidatePath("/dashboard/leads");
  return commission.id;
}

export async function recordSandboxPaymentAttempt(
  commissionId: string,
) {
  const session = await auth();
  if (
    !session?.user?.id ||
    (session.user.role !== "PROFESSIONAL" &&
      session.user.role !== "ADMIN")
  ) {
    throw new Error("Forbidden");
  }

  const commission = await prisma.commission.findUnique({
    where: { id: commissionId },
    include: {
      professionalProfile: true,
    },
  });
  if (!commission) {
    throw new Error("עמלה לא נמצאה");
  }
  if (
    session.user.role === "PROFESSIONAL" &&
    commission.professionalProfile.userId !== session.user.id
  ) {
    throw new Error("העמלה אינה שייכת לבעל המקצוע");
  }

  const providerReference = `sandbox-${commissionId}-${Date.now()}`;
  const payment = await prisma.commissionPayment.create({
    data: {
      commissionId,
      amountAgorot: commission.commissionAmountAgorot,
      status: "PENDING",
      provider: "SANDBOX",
      providerPaymentId: providerReference,
    },
  });

  revalidatePath("/dashboard/commissions");
  return {
    paymentId: payment.id,
    providerReference,
  };
}
