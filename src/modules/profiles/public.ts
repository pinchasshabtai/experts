import { prisma } from "@/lib/db/prisma";

export type PublicProfessional = {
  id: string;
  businessName: string | null;
  description: string | null;
  yearsExperience: number;
  profileImageUrl: string | null;
  verificationStatus: "NOT_STARTED" | "PENDING" | "APPROVED" | "REJECTED" | "NEEDS_MORE_INFO";
  services: Array<{ title: string }>;
  areas: Array<{ city: string | null; region: string }>;
};

export type PublicSearchFilters = {
  query?: string;
  area?: string;
  category?: string;
  verified?: boolean;
};

export async function searchPublicProfessionals(
  filters: PublicSearchFilters,
): Promise<PublicProfessional[]> {
  const query = filters.query?.trim();
  const area = filters.area?.trim();
  const category = filters.category?.trim();

  return prisma.professionalProfile.findMany({
    where: {
      AND: [
        query
          ? {
              OR: [
                { businessName: { contains: query, mode: "insensitive" } },
                { description: { contains: query, mode: "insensitive" } },
                {
                  services: {
                    some: {
                      title: { contains: query, mode: "insensitive" },
                    },
                  },
                },
              ],
            }
          : {},
        area
          ? {
              areas: {
                some: {
                  OR: [
                    { city: { contains: area, mode: "insensitive" } },
                    { region: { contains: area, mode: "insensitive" } },
                  ],
                },
              },
            }
          : {},
        category
          ? {
              services: {
                some: {
                  category: {
                    is: {
                      slug: category,
                      active: true,
                    },
                  },
                },
              },
            }
          : {},
        filters.verified ? { verificationStatus: "APPROVED" } : {},
      ],
    },
    select: {
      id: true,
      businessName: true,
      description: true,
      yearsExperience: true,
      profileImageUrl: true,
      verificationStatus: true,
      services: {
        select: { title: true },
        take: 5,
      },
      areas: {
        select: { city: true, region: true },
        take: 5,
      },
    },
    take: 30,
  });
}

export async function getPublicProfessional(
  id: string,
): Promise<PublicProfessional | null> {
  return prisma.professionalProfile.findUnique({
    where: { id },
    select: {
      id: true,
      businessName: true,
      description: true,
      yearsExperience: true,
      profileImageUrl: true,
      verificationStatus: true,
      services: {
        select: { title: true },
        orderBy: { title: "asc" },
      },
      areas: {
        select: { city: true, region: true },
        orderBy: { region: "asc" },
      },
    },
  });
}

export async function getPublicCategories() {
  return prisma.category.findMany({
    where: { active: true, parentId: null },
    select: {
      id: true,
      name: true,
      slug: true,
    },
    orderBy: { name: "asc" },
  });
}

export async function getPublicCategory(slug: string) {
  return prisma.category.findUnique({
    where: { slug, active: true },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });
}
