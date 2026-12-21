import { PrismaAdapter } from "@auth/prisma-adapter";
import { cookies } from "next/headers";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

import { prisma } from "@/lib/db/prisma";
import type { UserRole } from "@/generated/prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole | null;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }

  interface User {
    role?: UserRole | null;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [Google],
  session: {
    strategy: "database",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ profile }) {
      if (!profile?.email) {
        return true;
      }

      const cookieStore = await cookies();
      const pendingRole = cookieStore.get("experts_pending_role")?.value;

      if (pendingRole === "CUSTOMER" || pendingRole === "PROFESSIONAL") {
        await prisma.user.updateMany({
          where: {
            email: profile.email,
            role: null,
          },
          data: {
            role: pendingRole,
          },
        });
        cookieStore.delete("experts_pending_role");
      }

      return true;
    },
    session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        session.user.role = user.role ?? null;
      }

      return session;
    },
  },
});
