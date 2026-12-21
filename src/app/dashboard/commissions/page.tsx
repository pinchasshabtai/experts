import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { recordSandboxPaymentAttempt } from "@/modules/commissions/actions";

export const instant = false;

export default async function ProfessionalCommissionsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if (session.user.role !== "PROFESSIONAL") {
    redirect("/dashboard");
  }

  const profile = await prisma.professionalProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) {
    redirect("/dashboard/profile");
  }

  const commissions = await prisma.commission.findMany({
    where: { professionalProfileId: profile.id },
    include: {
      payments: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const openAmount = commissions
    .filter((commission) => commission.status === "OPEN")
    .reduce((sum, commission) => sum + commission.commissionAmountAgorot, 0n);

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <h1 className="text-3xl font-bold">עמלות ותשלומים</h1>
      <p className="mt-3 rounded-xl border border-border bg-card p-4 text-sm">
        סכום עמלה פתוח: {(openAmount / 100n).toString()} ש״ח
      </p>

      {commissions.length ? (
        <div className="mt-6 grid gap-4">
          {commissions.map((commission) => {
            async function sandboxPayment(formData: FormData) {
              "use server";
              void formData;
              await recordSandboxPaymentAttempt(commission.id);
            }
            return (
              <article
                key={commission.id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <strong>
                      {(commission.commissionAmountAgorot / 100n).toString()} ש״ח
                    </strong>
                    <p className="mt-1 text-sm text-muted-foreground">
                      עסקה: {(commission.transactionAmountAgorot / 100n).toString()} ש״ח
                    </p>
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                    {commission.status}
                  </span>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  תאריך יעד: {commission.dueAt.toLocaleDateString("he-IL")}
                </p>
                {commission.status === "OPEN" ? (
                  <form action={sandboxPayment} className="mt-4">
                    <button
                      type="submit"
                      className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
                    >
                      יצירת תשלום Sandbox
                    </button>
                  </form>
                ) : null}
                {commission.payments.length ? (
                  <ul className="mt-4 grid gap-2">
                    {commission.payments.map((payment) => (
                      <li
                        key={payment.id}
                        className="rounded-lg border border-border p-3 text-sm"
                      >
                        {payment.provider} — {payment.status}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <p className="mt-6 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          אין עמלות פתוחות כרגע.
        </p>
      )}
    </main>
  );
}
