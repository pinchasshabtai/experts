import { redirect } from "next/navigation";

import { auth, signOut } from "@/auth";
import { hasAllowedRole } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
import {
  setProfessionalVerification,
  setReviewStatus,
} from "@/modules/admin/actions";

export const instant = false;

async function logout() {
  "use server";
  await signOut({ redirectTo: "/" });
}

export default async function AdminPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (!hasAllowedRole(session.user.role, ["ADMIN"])) {
    redirect("/dashboard");
  }

  const [
    users,
    professionals,
    customers,
    requests,
    reveals,
    transactions,
    completedTransactions,
    commissions,
    paidCommissions,
    disputes,
    reviews,
    pendingVerifications,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.professionalProfile.count(),
    prisma.customerProfile.count(),
    prisma.serviceRequest.count(),
    prisma.contactReveal.count(),
    prisma.transaction.count(),
    prisma.transaction.count({ where: { status: "COMPLETED" } }),
    prisma.commission.count(),
    prisma.commission.count({ where: { status: "PAID" } }),
    prisma.dispute.count({ where: { status: "OPEN" } }),
    prisma.review.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.professionalProfile.findMany({
      where: {
        verificationStatus: { in: ["PENDING", "NEEDS_MORE_INFO"] },
      },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { updatedAt: "desc" },
      take: 30,
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">אזור ניהול</p>
          <h1 className="mt-1 text-3xl font-bold">ממשק מנהל</h1>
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
      <section className="mt-8 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">נתוני מערכת</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["משתמשים", users],
            ["בעלי מקצוע", professionals],
            ["לקוחות", customers],
            ["פניות", requests],
            ["חשיפות", reveals],
            ["עסקאות", transactions],
            ["עסקאות הושלמו", completedTransactions],
            ["עמלות", commissions],
            ["עמלות שולמו", paidCommissions],
            ["מחלוקות פתוחות", disputes],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-lg border border-border p-4">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-2xl font-bold">{String(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">בקשות אימות</h2>
        {pendingVerifications.length ? (
          <div className="mt-4 grid gap-3">
            {pendingVerifications.map((profile) => {
              const approve =
                setProfessionalVerification.bind(
                  null,
                  profile.id,
                  "APPROVED",
                );
              const reject =
                setProfessionalVerification.bind(
                  null,
                  profile.id,
                  "REJECTED",
                );
              return (
                <article key={profile.id} className="rounded-lg border border-border p-4">
                  <strong>{profile.businessName ?? profile.user.name ?? "בעל מקצוע"}</strong>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {profile.user.email}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <form action={approve}>
                      <button type="submit" className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
                        אישור
                      </button>
                    </form>
                    <form action={reject}>
                      <button type="submit" className="h-9 rounded-lg border border-border px-4 text-sm font-semibold">
                        דחייה
                      </button>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">אין בקשות אימות ממתינות.</p>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">ביקורות אחרונות</h2>
        {reviews.length ? (
          <div className="mt-4 grid gap-3">
            {reviews.map((review) => {
              const hide = setReviewStatus.bind(null, review.id, "HIDDEN");
              return (
                <article key={review.id} className="rounded-lg border border-border p-4">
                  <strong>{review.rating}/5</strong>
                  <p className="mt-2 text-sm text-muted-foreground">{review.text ?? "ללא טקסט"}</p>
                  <form action={hide} className="mt-3">
                    <button type="submit" className="text-sm font-semibold">הסתרה</button>
                  </form>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">אין ביקורות.</p>
        )}
      </section>
    </main>
  );
}
