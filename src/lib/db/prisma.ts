import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL must be set to connect to PostgreSQL.");
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}

declare global {
  var expertsPrisma: ReturnType<typeof createPrismaClient> | undefined;
}

export const prisma = globalThis.expertsPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.expertsPrisma = prisma;
}
