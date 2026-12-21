import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { UserRole } from "@/generated/prisma/client";

export const instant = false;

const roleSchema = z.enum(["CUSTOMER", "PROFESSIONAL"]);

async function chooseRole(formData: FormData) {
  "use server";

  const parsed = roleSchema.safeParse(formData.get("role"));
  if (!parsed.success) {
    throw new Error("יש לבחור תפקיד תקין.");
  }

  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const updated = await prisma.user.updateMany({
    where: {
      id: session.user.id,
      role: null,
    },
    data: {
      role: parsed.data as UserRole,
    },
  });

  if (updated.count !== 1) {
    redirect("/dashboard");
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export default async function OnboardingPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role) {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center px-5">
      <section className="w-full rounded-2xl border border-border bg-card p-7">
        <h1 className="text-center text-2xl font-bold">איך תרצו להשתמש במומחים?</h1>
        <p className="mt-3 text-center text-sm leading-7 text-muted-foreground">
          הבחירה קובעת את אזור העבודה והתפריטים הזמינים. לא ניתן לשנות אותה בהרשמה זו.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {([
            ["CUSTOMER", "לקוח", "מחפש בעלי מקצוע ושולח פניות"],
            ["PROFESSIONAL", "בעל מקצוע", "מציג שירותים ומנהל פניות ועסקאות"],
          ] as const).map(([role, title, description]) => (
            <form action={chooseRole} key={role}>
              <input name="role" type="hidden" value={role} />
              <button
                type="submit"
                className="h-full min-h-36 w-full rounded-xl border border-border bg-background p-5 text-right hover:border-primary"
              >
                <strong className="block text-lg">{title}</strong>
                <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                  {description}
                </span>
              </button>
            </form>
          ))}
        </div>
      </section>
    </main>
  );
}
