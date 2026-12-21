import { redirect } from "next/navigation";

import { auth, signOut } from "@/auth";
import { hasAllowedRole } from "@/lib/auth/authorization";
import Link from "next/link";

export const instant = false;

async function logout() {
  "use server";
  await signOut({ redirectTo: "/" });
}

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (!session.user.role) {
    redirect("/onboarding");
  }

  if (session.user.role === "ADMIN") {
    redirect("/admin");
  }

  if (!hasAllowedRole(session.user.role, ["CUSTOMER", "PROFESSIONAL"])) {
    redirect("/onboarding");
  }

  const isProfessional = session.user.role === "PROFESSIONAL";

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {isProfessional ? "אזור בעל מקצוע" : "אזור לקוח"}
          </p>
          <h1 className="mt-1 text-3xl font-bold">
            שלום, {session.user.name ?? "משתמש"}
          </h1>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold"
          >
            יציאה
          </button>
        </form>
      </header>

      <Link
        href="/dashboard/profile"
        className="mt-6 inline-flex h-11 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold"
      >
        עריכת פרופיל
      </Link>
      {session.user.role === "CUSTOMER" ? (
        <Link
          href="/dashboard/requests"
          className="mr-3 mt-6 inline-flex h-11 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold"
        >
          הפניות שלי
        </Link>
      ) : (
        <>
          <Link
            href="/dashboard/leads"
            className="mr-3 mt-6 inline-flex h-11 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold"
          >
            פניות נכנסות
          </Link>
          <Link
            href="/dashboard/commissions"
            className="mr-3 mt-6 inline-flex h-11 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold"
          >
            עמלות
          </Link>
        </>
      )}

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {(
          isProfessional
            ? ["פרופיל", "פניות", "עסקאות"]
            : ["פניות", "הצעות", "עסקאות"]
        ).map((item) => (
          <div
            key={item}
            className="min-h-32 rounded-xl border border-border bg-card p-5"
          >
            <h2 className="font-semibold">{item}</h2>
            <p className="mt-2 text-sm text-muted-foreground">בשלב ההקמה</p>
          </div>
        ))}
      </section>
    </main>
  );
}
