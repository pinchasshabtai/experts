"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { hasAllowedRole } from "@/lib/auth/authorization";
import { createServiceRequestSchema } from "./validation";
import {
  canCustomerTransition,
  canProfessionalTransition,
} from "./status";

async function requireCustomer() {
  const session = await auth();
  if (!session?.user?.id || !hasAllowedRole(session.user.role, ["CUSTOMER"])) {
    throw new Error("Forbidden");
  }
  return session.user.id;
}

async function requireProfessional() {
  const session = await auth();
  if (!session?.user?.id || !hasAllowedRole(session.user.role, ["PROFESSIONAL"])) {
    throw new Error("Forbidden");
  }
  return session.user.id;
}

export async function createServiceRequest(
  professionalProfileId: string,
  formData: FormData,
) {
  const customerId = await requireCustomer();

  const parsed = createServiceRequestSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    region: formData.get("region") || undefined,
    city: formData.get("city") || undefined,
    preferredDate: formData.get("preferredDate") || undefined,
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "נתוני הפנייה אינם תקינים");
  }

  const professional = await prisma.professionalProfile.findUnique({
    where: { id: professionalProfileId },
  });

  if (!professional) {
    throw new Error("בעל המקצוע לא נמצא");
  }

  const request = await prisma.serviceRequest.create({
    data: {
      customerId,
      professionalProfileId,
      title: parsed.data.title,
      description: parsed.data.description,
      region: parsed.data.region || null,
      city: parsed.data.city || null,
      preferredDate: parsed.data.preferredDate,
      status: "NEW",
      statusHistory: {
        create: {
          next: "NEW",
          actorId: customerId,
          note: "נוצרה פנייה חדשה",
        },
      },
    },
  });

  revalidatePath("/dashboard/requests");
  revalidatePath("/dashboard/leads");
  return request.id;
}

export async function createServiceRequestAndRedirect(
  professionalProfileId: string,
  formData: FormData,
) {
  const requestId = await createServiceRequest(professionalProfileId, formData);
  redirect(`/dashboard/requests/${requestId}`);
}

export async function revealContactDetails(
  serviceRequestId: string,
  source = "PROFESSIONAL_PROFILE",
) {
  const customerId = await requireCustomer();

  const request = await prisma.serviceRequest.findUnique({
    where: { id: serviceRequestId },
  });

  if (!request || request.customerId !== customerId) {
    await prisma.contactRevealAttempt.create({
      data: {
        customerId,
        success: false,
        reason: "REQUEST_NOT_FOUND_OR_NOT_OWNED",
      },
    });
    throw new Error("לא ניתן לחשוף פרטים עבור פנייה זו");
  }

  const existingReveal = await prisma.contactReveal.findFirst({
    where: {
      customerId,
      professionalProfileId: request.professionalProfileId,
      serviceRequestId,
    },
  });

  if (existingReveal) {
    await prisma.contactRevealAttempt.create({
      data: {
        customerId,
        professionalProfileId: request.professionalProfileId,
        serviceRequestId,
        success: true,
      },
    });

    revalidatePath("/dashboard/requests");
    revalidatePath("/dashboard/leads");

    return {
      phone: existingReveal.revealedPhone,
      whatsapp: existingReveal.revealedWhatsapp,
    };
  }

  const rateLimitSince = new Date(Date.now() - 10 * 60 * 1000);
  const recentSuccessfulRevealCount = await prisma.contactReveal.count({
    where: {
      customerId,
      revealedAt: { gte: rateLimitSince },
    },
  });

  if (recentSuccessfulRevealCount >= 10) {
    await prisma.contactRevealAttempt.create({
      data: {
        customerId,
        professionalProfileId: request.professionalProfileId,
        serviceRequestId,
        success: false,
        reason: "RATE_LIMITED",
      },
    });
    throw new Error("בוצעו יותר מדי חשיפות בפרק זמן קצר");
  }

  const professional = await prisma.professionalProfile.findUnique({
    where: { id: request.professionalProfileId },
  });

  if (!professional) {
    throw new Error("פרטי בעל המקצוע אינם זמינים");
  }

  const revealedPhone = professional.displayPhone ? professional.phone : null;
  const revealedWhatsapp = professional.displayWhatsapp
    ? professional.whatsapp
    : null;

  if (!revealedPhone && !revealedWhatsapp) {
    await prisma.contactRevealAttempt.create({
      data: {
        customerId,
        professionalProfileId: request.professionalProfileId,
        serviceRequestId,
        success: false,
        reason: "NO_CONTACT_METHOD_ENABLED",
      },
    });
    throw new Error("בעל המקצוע לא הגדיר פרטי התקשרות לחשיפה");
  }

  const idempotencyKey = `reveal:${customerId}:${request.professionalProfileId}:${serviceRequestId}`;
  const [reveal] = await prisma.$transaction([
    prisma.contactReveal.create({
      data: {
        customerId,
        professionalProfileId: request.professionalProfileId,
        serviceRequestId,
        revealedPhone,
        revealedWhatsapp,
        source,
        idempotencyKey,
      },
    }),
    prisma.serviceRequest.update({
      where: { id: serviceRequestId },
      data: {
        status: "CONTACT_REVEAL",
        statusHistory: {
          create: {
            previous: request.status,
            next: "CONTACT_REVEAL",
            actorId: customerId,
            note: "חשפו פרטי התקשרות",
          },
        },
      },
    }),
  ]);

  await prisma.contactRevealAttempt.create({
    data: {
      customerId,
      professionalProfileId: request.professionalProfileId,
      serviceRequestId,
      success: true,
    },
  });

  revalidatePath(`/dashboard/requests`);
  revalidatePath(`/dashboard/leads`);

  return {
    phone: reveal.revealedPhone,
    whatsapp: reveal.revealedWhatsapp,
  };
}

export async function updateRequestStatusByProfessional(
  serviceRequestId: string,
  nextStatus: "VIEWED" | "CONTACTED" | "QUOTE_SENT" | "REJECTED" | "CLOSED",
) {
  const userId = await requireProfessional();
  const profile = await prisma.professionalProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new Error("פרופיל בעל מקצוע לא נמצא");
  }

  const request = await prisma.serviceRequest.findUnique({
    where: { id: serviceRequestId },
  });

  if (!request || request.professionalProfileId !== profile.id) {
    throw new Error("הפנייה אינה שייכת לבעל המקצוע");
  }

  if (!canProfessionalTransition(request.status, nextStatus)) {
    throw new Error("מעבר סטטוס אינו חוקי");
  }

  await prisma.$transaction([
    prisma.serviceRequest.update({
      where: { id: serviceRequestId },
      data: {
        status: nextStatus,
        statusHistory: {
          create: {
            previous: request.status,
            next: nextStatus,
            actorId: userId,
          },
        },
      },
    }),
  ]);

  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/requests");
}

export async function updateRequestStatusByCustomer(
  serviceRequestId: string,
  nextStatus: "ACCEPTED" | "REJECTED" | "CLOSED",
) {
  const userId = await requireCustomer();
  const request = await prisma.serviceRequest.findUnique({
    where: { id: serviceRequestId },
  });

  if (!request || request.customerId !== userId) {
    throw new Error("הפנייה אינה שייכת ללקוח");
  }

  if (!canCustomerTransition(request.status, nextStatus)) {
    throw new Error("מעבר סטטוס אינו חוקי");
  }

  await prisma.$transaction([
    prisma.serviceRequest.update({
      where: { id: serviceRequestId },
      data: {
        status: nextStatus,
        statusHistory: {
          create: {
            previous: request.status,
            next: nextStatus,
            actorId: userId,
          },
        },
      },
    }),
  ]);

  revalidatePath("/dashboard/requests");
  revalidatePath("/dashboard/leads");
}
