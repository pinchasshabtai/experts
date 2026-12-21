"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { hasAllowedRole } from "@/lib/auth/authorization";
import {
  disputeSchema,
  parseTransactionAmountAgorot,
  transactionAmountSchema,
} from "./validation";
import { ensureCommissionForCompletedTransaction } from "@/modules/commissions/actions";

async function requireProfessional() {
  const session = await auth();
  if (!session?.user?.id || !hasAllowedRole(session.user.role, ["PROFESSIONAL"])) {
    throw new Error("Forbidden");
  }
  return session.user.id;
}

async function requireCustomer() {
  const session = await auth();
  if (!session?.user?.id || !hasAllowedRole(session.user.role, ["CUSTOMER"])) {
    throw new Error("Forbidden");
  }
  return session.user.id;
}

export async function reportTransactionCompletion(
  transactionId: string,
  formData: FormData,
) {
  const userId = await requireProfessional();
  const profile = await prisma.professionalProfile.findUnique({
    where: { userId },
  });
  if (!profile) {
    throw new Error("פרופיל בעל המקצוע לא נמצא");
  }

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (
    !transaction ||
    transaction.professionalProfileId !== profile.id
  ) {
    throw new Error("העסקה אינה שייכת לבעל המקצוע");
  }
  if (transaction.status !== "IN_PROGRESS") {
    throw new Error("השלמת העסקה כבר דווחה או נסגרה");
  }

  const amountInput = String(formData.get("amountIls") ?? "").trim();
  if (!transactionAmountSchema.safeParse(amountInput).success) {
    throw new Error("יש להזין סכום סופי תקין בשקלים");
  }
  const amountAgorot = parseTransactionAmountAgorot(amountInput);
  if (amountAgorot <= 0n) {
    throw new Error("סכום העסקה חייב להיות גדול מאפס");
  }

  const paymentMethod = String(formData.get("paymentMethod") ?? "").trim();
  const paymentDateInput = String(formData.get("paymentDate") ?? "").trim();
  const paymentDate = paymentDateInput
    ? new Date(`${paymentDateInput}T00:00:00.000Z`)
    : null;

  const now = new Date();
  const autoCompleteAt = new Date(now);
  autoCompleteAt.setUTCDate(autoCompleteAt.getUTCDate() + 7);

  await prisma.$transaction(async (tx) => {
    await tx.transaction.update({
      where: { id: transactionId },
      data: {
        status: "COMPLETION_REPORTED",
        finalAmountAgorot: amountAgorot,
        professionalReportedAt: now,
        autoCompleteAt,
        statusHistory: {
          create: {
            previousStatus: "IN_PROGRESS",
            nextStatus: "COMPLETION_REPORTED",
            actorId: userId,
            note: "בעל המקצוע דיווח על השלמת העבודה",
          },
        },
      },
    });

    const confirmation = await tx.transactionConfirmation.findFirst({
      where: { transactionId },
    });
    if (confirmation) {
      await tx.transactionConfirmation.update({
        where: { id: confirmation.id },
        data: {
          professionalConfirmed: true,
          professionalAmountAgorot: amountAgorot,
          paymentMethod: paymentMethod || null,
          paymentDate,
          professionalReportedAt: now,
        },
      });
    } else {
      await tx.transactionConfirmation.create({
        data: {
          transactionId,
          professionalConfirmed: true,
          professionalAmountAgorot: amountAgorot,
          paymentMethod: paymentMethod || null,
          paymentDate,
          professionalReportedAt: now,
        },
      });
    }
  });

  revalidatePath(`/dashboard/requests/${transaction.serviceRequestId}`);
  revalidatePath("/dashboard/leads");
}

export async function confirmTransactionCompletion(
  transactionId: string,
  formData: FormData,
) {
  const userId = await requireCustomer();
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (!transaction || transaction.customerId !== userId) {
    throw new Error("העסקה אינה שייכת ללקוח");
  }
  if (transaction.status !== "COMPLETION_REPORTED") {
    throw new Error("העסקה אינה ממתינה לאישור לקוח");
  }

  const amountInput = String(formData.get("amountIls") ?? "").trim();
  if (amountInput && !transactionAmountSchema.safeParse(amountInput).success) {
    throw new Error("יש להזין סכום סופי תקין בשקלים");
  }
  const amountAgorot = amountInput
    ? parseTransactionAmountAgorot(amountInput)
    : transaction.finalAmountAgorot;

  if (
    amountAgorot === null ||
    (transaction.finalAmountAgorot !== null &&
      amountAgorot !== transaction.finalAmountAgorot)
  ) {
    await prisma.$transaction(async (tx) => {
      await tx.transaction.update({
        where: { id: transactionId },
        data: {
          status: "DISPUTED",
          customerRespondedAt: new Date(),
          statusHistory: {
            create: {
              previousStatus: "COMPLETION_REPORTED",
              nextStatus: "DISPUTED",
              actorId: userId,
              note: "הלקוח לא אישר את הסכום המדווח",
            },
          },
        },
      });
      await tx.dispute.create({
        data: {
          transactionId,
          customerId: userId,
          reason: "הלקוח לא אישר את הסכום הסופי המדווח",
          status: "OPEN",
        },
      });
    });
  } else {
    await prisma.$transaction(async (tx) => {
      await tx.transaction.update({
        where: { id: transactionId },
        data: {
          status: "COMPLETED",
          finalAmountAgorot: amountAgorot,
          customerRespondedAt: new Date(),
          completedAt: new Date(),
          statusHistory: {
            create: {
              previousStatus: "COMPLETION_REPORTED",
              nextStatus: "COMPLETED",
              actorId: userId,
              note: "הלקוח אישר את השלמת העסקה",
            },
          },
        },
      });
      await tx.transactionConfirmation.updateMany({
        where: { transactionId },
        data: {
          customerConfirmed: true,
          customerAmountAgorot: amountAgorot,
          customerRespondedAt: new Date(),
        },
      });
    });
    await ensureCommissionForCompletedTransaction(transactionId);
  }

  revalidatePath(`/dashboard/requests/${transaction.serviceRequestId}`);
  revalidatePath("/dashboard/leads");
}

export async function openTransactionDispute(
  transactionId: string,
  formData: FormData,
) {
  const userId = await requireCustomer();
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (!transaction || transaction.customerId !== userId) {
    throw new Error("העסקה אינה שייכת ללקוח");
  }

  const parsed = disputeSchema.safeParse({
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "יש לתאר את המחלוקת");
  }

  await prisma.$transaction(async (tx) => {
    await tx.transaction.update({
      where: { id: transactionId },
      data: {
        status: "DISPUTED",
        customerRespondedAt: new Date(),
        statusHistory: {
          create: {
            previousStatus: transaction.status,
            nextStatus: "DISPUTED",
            actorId: userId,
            note: "הלקוח פתח מחלוקת",
          },
        },
      },
    });
    await tx.dispute.create({
      data: {
        transactionId,
        customerId: userId,
        reason: parsed.data.reason,
        status: "OPEN",
      },
    });
  });

  revalidatePath(`/dashboard/requests/${transaction.serviceRequestId}`);
  revalidatePath("/dashboard/leads");
}

export async function autoCompleteExpiredTransactions() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    throw new Error("Forbidden");
  }
  const now = new Date();
  const transactions = await prisma.transaction.findMany({
    where: {
      status: "COMPLETION_REPORTED",
      autoCompleteAt: { lte: now },
    },
  });

  await prisma.$transaction(
    transactions.map((transaction) =>
      prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          status: "COMPLETED",
          completedAt: now,
          statusHistory: {
            create: {
              previousStatus: "COMPLETION_REPORTED",
              nextStatus: "COMPLETED",
              actorId: transaction.customerId,
              note: "אושר אוטומטית לאחר 7 ימים ללא תגובת לקוח",
            },
          },
        },
      }),
    ),
  );
  for (const transaction of transactions) {
    await ensureCommissionForCompletedTransaction(transaction.id);
  }
}
