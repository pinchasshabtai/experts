"use server";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { hasAllowedRole } from "@/lib/auth/authorization";
import {
  customerProfileSchema,
  professionalProfileSchema,
  professionalServiceSchema,
  serviceAreaSchema,
} from "./validation";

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

export async function updateCustomerProfile(formData: FormData) {
  const userId = await requireCustomer();
  const parsed = customerProfileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "נתוני הפרופיל אינם תקינים");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { name: parsed.data.name },
    }),
    prisma.customerProfile.upsert({
      where: { userId },
      create: { userId, phone: parsed.data.phone || null },
      update: { phone: parsed.data.phone || null },
    }),
  ]);

  revalidatePath("/dashboard/profile");
}

export async function updateProfessionalProfile(formData: FormData) {
  const userId = await requireProfessional();
  const parsed = professionalProfileSchema.safeParse({
    businessName: formData.get("businessName"),
    description: formData.get("description") || undefined,
    phone: formData.get("phone"),
    whatsapp: formData.get("whatsapp"),
    yearsExperience: formData.get("yearsExperience"),
    profileImageUrl: formData.get("profileImageUrl") || undefined,
    coverImageUrl: formData.get("coverImageUrl") || undefined,
    displayPhone: formData.get("displayPhone") || undefined,
    displayWhatsapp: formData.get("displayWhatsapp") || undefined,
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "נתוני הפרופיל אינם תקינים");
  }

  await prisma.professionalProfile.upsert({
    where: { userId },
    create: {
      userId,
      businessName: parsed.data.businessName,
      description: parsed.data.description || null,
      phone: parsed.data.phone || null,
      whatsapp: parsed.data.whatsapp || null,
      yearsExperience: parsed.data.yearsExperience,
      profileImageUrl: parsed.data.profileImageUrl || null,
      coverImageUrl: parsed.data.coverImageUrl || null,
      displayPhone: parsed.data.displayPhone === "on",
      displayWhatsapp: parsed.data.displayWhatsapp === "on",
    },
    update: {
      businessName: parsed.data.businessName,
      description: parsed.data.description || null,
      phone: parsed.data.phone || null,
      whatsapp: parsed.data.whatsapp || null,
      yearsExperience: parsed.data.yearsExperience,
      profileImageUrl: parsed.data.profileImageUrl || null,
      coverImageUrl: parsed.data.coverImageUrl || null,
      displayPhone: parsed.data.displayPhone === "on",
      displayWhatsapp: parsed.data.displayWhatsapp === "on",
    },
  });

  revalidatePath("/dashboard/profile");
}

export async function addProfessionalService(formData: FormData) {
  const userId = await requireProfessional();
  const parsed = professionalServiceSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "נתוני השירות אינם תקינים");
  }

  const profile = await prisma.professionalProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new Error("יש ליצור תחילה את פרופיל בעל המקצוע");
  }

  await prisma.professionalService.upsert({
    where: {
      professionalProfileId_title: {
        professionalProfileId: profile.id,
        title: parsed.data.title,
      },
    },
    create: {
      professionalProfileId: profile.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
    },
    update: {
      description: parsed.data.description || null,
    },
  });

  revalidatePath("/dashboard/profile");
}

export async function deleteProfessionalService(serviceId: string) {
  const userId = await requireProfessional();
  await prisma.professionalService.deleteMany({
    where: {
      id: serviceId,
      professionalProfile: { userId },
    },
  });
  revalidatePath("/dashboard/profile");
}

export async function addServiceArea(formData: FormData) {
  const userId = await requireProfessional();
  const parsed = serviceAreaSchema.safeParse({
    region: formData.get("region"),
    city: formData.get("city") || undefined,
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "נתוני האזור אינם תקינים");
  }

  const profile = await prisma.professionalProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new Error("יש ליצור תחילה את פרופיל בעל המקצוע");
  }

  const existingArea = await prisma.serviceArea.findFirst({
    where: {
      professionalProfileId: profile.id,
      region: parsed.data.region,
      city: parsed.data.city || null,
    },
  });

  if (!existingArea) {
    await prisma.serviceArea.create({
      data: {
        professionalProfileId: profile.id,
        region: parsed.data.region,
        city: parsed.data.city || null,
      },
    });
  }

  revalidatePath("/dashboard/profile");
}

export async function deleteServiceArea(areaId: string) {
  const userId = await requireProfessional();
  await prisma.serviceArea.deleteMany({
    where: {
      id: areaId,
      professionalProfile: { userId },
    },
  });
  revalidatePath("/dashboard/profile");
}

export async function uploadVerificationDocument(formData: FormData) {
  const userId = await requireProfessional();
  const documentType = String(formData.get("documentType") ?? "").trim();
  const file = formData.get("file");

  if (documentType.length < 2 || documentType.length > 80) {
    throw new Error("יש לבחור סוג מסמך תקין");
  }

  if (!(file instanceof File)) {
    throw new Error("יש לבחור קובץ");
  }

  const allowedTypes = new Map([
    ["application/pdf", "pdf"],
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
  ]);
  const extension = allowedTypes.get(file.type);

  if (!extension) {
    throw new Error("סוג הקובץ חייב להיות PDF, JPEG או PNG");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("גודל הקובץ אינו יכול לעלות על 5MB");
  }

  const profile = await prisma.professionalProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new Error("יש ליצור תחילה את פרופיל בעל המקצוע");
  }

  const documentId = randomUUID();
  const storageDirectory = path.join(
    process.cwd(),
    ".data",
    "verification-documents",
  );
  const storageKey = path.join(
    storageDirectory,
    `${documentId}.${extension}`,
  );
  await mkdir(storageDirectory, { recursive: true, mode: 0o700 });
  await writeFile(storageKey, Buffer.from(await file.arrayBuffer()), {
    mode: 0o600,
  });

  await prisma.$transaction([
    prisma.verificationDocument.create({
      data: {
        professionalProfileId: profile.id,
        documentType,
        originalName: file.name,
        storageKey: storageKey,
        mimeType: file.type,
        sizeBytes: file.size,
        status: "PENDING",
      },
    }),
    prisma.professionalProfile.update({
      where: { id: profile.id },
      data: { verificationStatus: "PENDING" },
    }),
  ]);

  revalidatePath("/dashboard/profile");
}
