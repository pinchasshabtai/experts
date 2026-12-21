import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { updateRequestStatusByProfessional } from "@/modules/requests/actions";
import { sendQuote } from "@/modules/quotes/actions";
import { reportTransactionCompletion } from "@/modules/transactions/actions";

export const instant = false;

export default async function ProfessionalLeadsPage() {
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

  const requests = await prisma.serviceRequest.findMany({
    where: { professionalProfileId: profile.id },
    include: {
      customer: {
        select: { name: true, email: true },
      },
      transaction: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <h1 className="text-3xl font-bold">פניות נכנסות</h1>
      {requests.length ? (
        <div className="mt-6 grid gap-4">
          {requests.map((request) => {
            const viewed = updateRequestStatusByProfessional.bind(
              null,
              request.id,
              "VIEWED",
            );
            const contacted = updateRequestStatusByProfessional.bind(
              null,
              request.id,
              "CONTACTED",
            );
            const quoteAction = sendQuote.bind(null, request.id);
            const reportCompletion =
              request.transaction?.status === "IN_PROGRESS"
                ? reportTransactionCompletion.bind(
                    null,
                    request.transaction.id,
                  )
                : null;

            return (
              <article
                key={request.id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold">{request.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {request.customer.name ??
                        request.customer.email ??
                        "לקוח"}
                    </p>
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                    {request.status}
                  </span>
                </div>
                <p className="mt-4 line-clamp-3 text-sm leading-7 text-muted-foreground">
                  {request.description}
                </p>
                {request.city || request.region ? (
                  <p className="mt-3 text-sm">
                    מיקום:{" "}
                    {[request.city, request.region].filter(Boolean).join(", ")}
                  </p>
                ) : null}
                <div className="mt-4 flex gap-3">
                  {request.status === "NEW" ? (
                    <form action={viewed}>
                      <button
                        type="submit"
                        className="h-10 rounded-lg border border-border px-4 text-sm font-semibold"
                      >
                        סימון כנקראה
                      </button>
                    </form>
                  ) : null}
                  {["NEW", "VIEWED", "CONTACT_REVEAL"].includes(
                    request.status,
                  ) ? (
                    <form action={contacted}>
                      <button
                        type="submit"
                        className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
                      >
                        סומן יצירת קשר
                      </button>
                    </form>
                  ) : null}
                </div>
                {["CONTACTED", "QUOTE_SENT", "ACCEPTED"].includes(
                  request.status,
                ) ? (
                  <form
                    action={quoteAction}
                    className="mt-5 grid gap-3 rounded-lg border border-border p-4"
                  >
                    <h3 className="font-bold">שליחת הצעת מחיר</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="grid gap-1 text-sm">
                        סכום בש״ח
                        <input
                          name="amountIls"
                          inputMode="decimal"
                          placeholder="1000.00"
                          className="h-10 rounded-lg border border-input bg-background px-3"
                          required
                        />
                      </label>
                      <label className="grid gap-1 text-sm">
                        תוקף
                        <input
                          name="validUntil"
                          type="date"
                          className="h-10 rounded-lg border border-input bg-background px-3"
                          required
                        />
                      </label>
                    </div>
                    <label className="grid gap-1 text-sm">
                      תיאור השירות
                      <input
                        name="description"
                        className="h-10 rounded-lg border border-input bg-background px-3"
                        required
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      פירוט העבודה
                      <textarea
                        name="workDetails"
                        className="min-h-20 rounded-lg border border-input bg-background p-3"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      הערות ותנאים
                      <textarea
                        name="notes"
                        className="min-h-20 rounded-lg border border-input bg-background p-3"
                      />
                      <input name="terms" type="hidden" value="" />
                    </label>
                    <button
                      type="submit"
                      className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
                    >
                      שליחת הצעה
                    </button>
                  </form>
                ) : null}
                {reportCompletion ? (
                  <form
                    action={reportCompletion}
                    className="mt-5 grid gap-3 rounded-lg border border-border p-4"
                  >
                    <h3 className="font-bold">דיווח השלמת עבודה</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="grid gap-1 text-sm">
                        סכום סופי ששולם בש״ח
                        <input
                          name="amountIls"
                          inputMode="decimal"
                          placeholder="1000.00"
                          className="h-10 rounded-lg border border-input bg-background px-3"
                          required
                        />
                      </label>
                      <label className="grid gap-1 text-sm">
                        תאריך תשלום
                        <input
                          name="paymentDate"
                          type="date"
                          className="h-10 rounded-lg border border-input bg-background px-3"
                        />
                      </label>
                    </div>
                    <label className="grid gap-1 text-sm">
                      אמצעי תשלום
                      <input
                        name="paymentMethod"
                        placeholder="העברה, מזומן או כרטיס"
                        className="h-10 rounded-lg border border-input bg-background px-3"
                      />
                    </label>
                    <button
                      type="submit"
                      className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
                    >
                      דיווח שהעבודה הושלמה
                    </button>
                  </form>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <p className="mt-6 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          אין פניות נכנסות כרגע.
        </p>
      )}
    </main>
  );
}
