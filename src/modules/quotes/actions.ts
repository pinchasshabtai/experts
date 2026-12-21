"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { hasAllowedRole } from "@/lib/auth/authorization";
import { parseAmountAgorot, quoteSchema } from "./validation";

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

export async function sendQuote(serviceRequestId: string, formData: FormData) {
  const userId = await requireProfessional();
  const profile = await prisma.professionalProfile.findUnique({
    where: { userId },
  });
  if (!profile) {
    throw new Error("פרופיל בעל המקצוע לא נמצא");
  }

  const request = await prisma.serviceRequest.findUnique({
    where: { id: serviceRequestId },
  });
  if (!request || request.professionalProfileId !== profile.id) {
    throw new Error("הפנייה אינה שייכת לבעל המקצוע");
  }

  const parsed = quoteSchema.safeParse({
    amountIls: formData.get("amountIls"),
    description: formData.get("description"),
    workDetails: formData.get("workDetails") || undefined,
    notes: formData.get("notes") || undefined,
    terms: formData.get("terms") || undefined,
    validUntil: formData.get("validUntil"),
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "נתוני ההצעה אינם תקינים");
  }

  const validUntil = new Date(`${parsed.data.validUntil}T23:59:59.999Z`);
  if (Number.isNaN(validUntil.getTime()) || validUntil <= new Date()) {
    throw new Error("תוקף ההצעה חייב להיות עתידי");
  }

  const existing = await prisma.quote.findFirst({
    where: {
      serviceRequestId,
      professionalProfileId: profile.id,
      status: "SENT",
      validUntil: { gte: new Date() },
    },
  });
  if (existing) {
    revalidatePath("/dashboard/leads");
    revalidatePath(`/dashboard/requests/${serviceRequestId}`);
    return;
  }

  const amountAgorot = parseAmountAgorot(parsed.data.amountIls);
  if (amountAgorot <= 0n) {
    throw new Error("סכום ההצעה חייב להיות גדול מאפס");
  }

  await prisma.$transaction(async (tx) => {
    const created = await tx.quote.create({
      data: {
        serviceRequestId,
        professionalProfileId: profile.id,
        amountAgorot,
        description: parsed.data.description,
        workDetails: parsed.data.workDetails || null,
        notes: parsed.data.notes || null,
        terms: parsed.data.terms || null,
        validUntil,
        status: "SENT",
        history: {
          create: {
            nextStatus: "SENT",
            amountAgorot,
            actorId: userId,
            note: "הצעה נשלחה",
          },
        },
      },
    });

    await tx.serviceRequest.update({
      where: { id: serviceRequestId },
      data: {
        status: "QUOTE_SENT",
        statusHistory: {
          create: {
            previous: request.status,
            next: "QUOTE_SENT",
            actorId: userId,
            note: "נשלחה הצעת מחיר",
          },
        },
      },
    });

    return created;
  });

  revalidatePath("/dashboard/leads");
  revalidatePath(`/dashboard/requests/${serviceRequestId}`);
}

export async function respondToQuote(
  quoteId: string,
  response: "ACCEPTED" | "REJECTED" | "CHANGES_REQUESTED",
) {
  const userId = await requireCustomer();
  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
    include: { serviceRequest: true },
  });

  if (!quote || quote.serviceRequest.customerId !== userId) {
    throw new Error("ההצעה אינה שייכת ללקוח");
  }
  if (quote.status !== "SENT") {
    throw new Error("ההצעה אינה פתוחה לתגובה");
  }
  if (quote.validUntil <= new Date()) {
    throw new Error("תוקף ההצעה פג");
  }

  await prisma.$transaction(async (tx) => {
    await tx.quote.update({
      where: { id: quoteId },
      data: {
        status: response,
        history: {
          create: {
            previousStatus: "SENT",
            nextStatus: response,
            amountAgorot: quote.amountAgorot,
            actorId: userId,
          },
        },
      },
    });

    await tx.serviceRequest.update({
      where: { id: quote.serviceRequestId },
      data: {
        status:
          response === "ACCEPTED"
            ? "CONVERTED_TO_TRANSACTION"
            : response === "REJECTED"
              ? "REJECTED"
              : "QUOTE_SENT",
        statusHistory: {
          create: {
            previous: quote.serviceRequest.status,
            next:
              response === "ACCEPTED"
                ? "CONVERTED_TO_TRANSACTION"
                : response === "REJECTED"
                  ? "REJECTED"
                  : "QUOTE_SENT",
            actorId: userId,
            note:
              response === "CHANGES_REQUESTED"
                ? "הלקוח ביקש שינוי בהצעה"
                : undefined,
          },
        },
      },
    });

    if (response === "ACCEPTED") {
      const existingTransaction = await tx.transaction.findUnique({
        where: { quoteId: quoteId },
      });

      if (!existingTransaction) {
        await tx.transaction.create({
          data: {
            customerId: userId,
            professionalProfileId: quote.professionalProfileId,
            serviceRequestId: quote.serviceRequestId,
            quoteId: quoteId,
            agreedAmountAgorot: quote.amountAgorot,
            status: "IN_PROGRESS",
            statusHistory: {
              create: {
                nextStatus: "IN_PROGRESS",
                actorId: userId,
                note: "נוצרה עסקה מאישור הצעת המחיר",
              },
            },
          },
        });
      }
    }
  });

  revalidatePath(`/dashboard/requests/${quote.serviceRequestId}`);
  revalidatePath("/dashboard/leads");
}
