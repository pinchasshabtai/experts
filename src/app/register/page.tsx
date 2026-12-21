import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import { auth, signIn } from "@/auth";

export const instant = false;

async function registerAsCustomer() {
  "use server";
  (await cookies()).set("experts_pending_role", "CUSTOMER", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 10 * 60,
  });
  await signIn("google", { redirectTo: "/onboarding" });
}

async function registerAsProfessional() {
  "use server";
  (await cookies()).set("experts_pending_role", "PROFESSIONAL", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 10 * 60,
  });
  await signIn("google", { redirectTo: "/onboarding" });
}

export default async function RegisterPage() {
  const session = await auth();

  if (session?.user) {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center px-5">
      <section className="w-full rounded-2xl border border-border bg-card p-7">
        <h1 className="text-center text-2xl font-bold">הרשמה למומחים</h1>
        <p className="mt-3 text-center text-sm leading-7 text-muted-foreground">
          בחרו את סוג החשבון. תוכלו להשלים את הפרטים לאחר ההתחברות.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <form action={registerAsCustomer}>
            <button
              type="submit"
              className="h-full min-h-36 w-full rounded-xl border border-border bg-background p-5 text-right hover:border-primary"
            >
              <strong className="block text-lg">לקוח</strong>
              <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                מחפש בעל מקצוע, שולח פניות ועוקב אחר עבודה
              </span>
            </button>
          </form>

          <form action={registerAsProfessional}>
            <button
              type="submit"
              className="h-full min-h-36 w-full rounded-xl border border-border bg-background p-5 text-right hover:border-primary"
            >
              <strong className="block text-lg">בעל מקצוע</strong>
              <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                מציג שירותים, מקבל פניות ומנהל הצעות ועסקאות
              </span>
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
