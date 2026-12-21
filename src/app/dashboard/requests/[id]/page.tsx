import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import {
  revealContactDetails,
  updateRequestStatusByCustomer,
} from "@/modules/requests/actions";
import { respondToQuote } from "@/modules/quotes/actions";
import {
  confirmTransactionCompletion,
  openTransactionDispute,
} from "@/modules/transactions/actions";

export const instant = false;

type RequestDetailProps = {
  params: Promise<{ id: string }>;
};

export default async function CustomerRequestDetail({
  params,
}: RequestDetailProps) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if (session.user.role !== "CUSTOMER") {
    redirect("/dashboard");
  }

  const { id } = await params;
  const request = await prisma.serviceRequest.findUnique({
    where: { id },
    include: {
      professionalProfile: {
        select: {
          businessName: true,
        },
      },
      contactReveals: {
        orderBy: { revealedAt: "desc" },
        take: 1,
      },
      quotes: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      transaction: {
        include: {
          confirmations: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          disputes: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!request || request.customerId !== session.user.id) {
    redirect("/dashboard/requests");
  }

  const requestId = request.id;

  async function reveal(formData: FormData) {
    "use server";
    void formData;
    await revealContactDetails(requestId);
  }
  const reject = updateRequestStatusByCustomer.bind(
    null,
    request.id,
    "REJECTED",
  );
  const close = updateRequestStatusByCustomer.bind(null, request.id, "CLOSED");
  const latestReveal = request.contactReveals[0];
  const agreedAmountDisplay = request.transaction
    ? `${(request.transaction.agreedAmountAgorot / 100n).toString()} ש״ח`
    : null;
  const finalAmountDisplay =
    request.transaction?.finalAmountAgorot === null ||
    request.transaction?.finalAmountAgorot === undefined
      ? null
      : `${(request.transaction.finalAmountAgorot / 100n).toString()} ש״ח`;
  const finalAmountInput =
    request.transaction?.finalAmountAgorot === null ||
    request.transaction?.finalAmountAgorot === undefined
      ? ""
      : (request.transaction.finalAmountAgorot / 100n).toString();

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10">
      <h1 className="text-3xl font-bold">{request.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        סטטוס: {request.status}
      </p>

      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">פרטי הפנייה</h2>
        <p className="mt-3 whitespace-pre-line leading-8 text-muted-foreground">
          {request.description}
        </p>
        <p className="mt-3 text-sm">
          בעל המקצוע: {request.professionalProfile.businessName ?? "לא נקבע"}
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">פרטי התקשרות</h2>
        {latestReveal ? (
          <div className="mt-4 grid gap-3">
            {latestReveal.revealedPhone ? (
              <a
                href={`tel:${latestReveal.revealedPhone}`}
                className="h-11 rounded-lg border border-border px-4 py-3 text-sm font-semibold"
              >
                חייגן: {latestReveal.revealedPhone}
              </a>
            ) : null}
            {latestReveal.revealedWhatsapp ? (
              <a
                href={`https://wa.me/${latestReveal.revealedWhatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 rounded-lg border border-border px-4 py-3 text-sm font-semibold"
              >
                WhatsApp: {latestReveal.revealedWhatsapp}
              </a>
            ) : null}
          </div>
        ) : (
          <div className="mt-4">
            <p className="text-sm leading-7 text-muted-foreground">
              כדי ליצור קשר עם בעל המקצוע, פרטי ההתקשרות יוצגו לך.
              הפנייה תישמר באזור האישי כדי לעקוב אחר השירות.
              החשיפה אינה אישור לביצוע עסקה.
            </p>
            <form action={reveal} className="mt-4">
              <button
                type="submit"
                className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                הצג פרטי התקשרות
              </button>
            </form>
          </div>
        )}
      </section>

      {request.quotes.length ? (
        <section className="mt-6 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">הצעות מחיר</h2>
          <div className="mt-4 grid gap-4">
            {request.quotes.map((quote) => {
              const amount = (quote.amountAgorot / 100n).toString();
              const agorot = quote.amountAgorot % 100n;
              const formattedAmount =
                agorot === 0n
                  ? amount
                  : `${amount}.${agorot.toString().padStart(2, "0")}`;
              const accept = respondToQuote.bind(
                null,
                quote.id,
                "ACCEPTED",
              );
              const rejectQuote = respondToQuote.bind(
                null,
                quote.id,
                "REJECTED",
              );
              const requestChanges = respondToQuote.bind(
                null,
                quote.id,
                "CHANGES_REQUESTED",
              );

              return (
                <article
                  key={quote.id}
                  className="rounded-lg border border-border p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <strong>{formattedAmount} ש״ח</strong>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {quote.description}
                      </p>
                    </div>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                      {quote.status}
                    </span>
                  </div>
                  {quote.workDetails ? (
                    <p className="mt-3 text-sm">{quote.workDetails}</p>
                  ) : null}
                  {quote.notes ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      הערות: {quote.notes}
                    </p>
                  ) : null}
                  <p className="mt-3 text-xs text-muted-foreground">
                    בתוקף עד:{" "}
                    {quote.validUntil.toLocaleDateString("he-IL")}
                  </p>
                  {quote.status === "SENT" ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <form action={accept}>
                        <button
                          type="submit"
                          className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
                        >
                          אישור הצעה
                        </button>
                      </form>
                      <form action={requestChanges}>
                        <button
                          type="submit"
                          className="h-10 rounded-lg border border-border px-4 text-sm font-semibold"
                        >
                          בקשת שינוי
                        </button>
                      </form>
                      <form action={rejectQuote}>
                        <button
                          type="submit"
                          className="h-10 rounded-lg border border-border px-4 text-sm font-semibold"
                        >
                          דחיית הצעה
                        </button>
                      </form>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {request.transaction ? (
        <section className="mt-6 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">עסקה</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            סטטוס: {request.transaction.status}
          </p>
          <p className="mt-2 text-sm">
            סכום מוסכם: {agreedAmountDisplay}
          </p>
          {request.transaction.finalAmountAgorot !== null ? (
            <p className="mt-2 text-sm">
              סכום סופי מדווח: {finalAmountDisplay}
            </p>
          ) : null}

          {request.transaction.status === "COMPLETION_REPORTED" ? (
            <div className="mt-4 grid gap-3">
              {(() => {
                const confirm =
                  confirmTransactionCompletion.bind(
                    null,
                    request.transaction.id,
                  );
                const dispute =
                  openTransactionDispute.bind(
                    null,
                    request.transaction.id,
                  );
                return (
                  <>
                    <form action={confirm} className="flex flex-wrap gap-3">
                      <label className="grid gap-1 text-sm">
                        סכום סופי לאישור בש״ח
                        <input
                          name="amountIls"
                          inputMode="decimal"
                          defaultValue={finalAmountInput}
                          className="h-10 rounded-lg border border-input bg-background px-3"
                        />
                      </label>
                      <button
                        type="submit"
                        className="h-10 self-end rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
                      >
                        אישור השלמה
                      </button>
                    </form>
                    <form action={dispute} className="grid gap-2">
                      <label className="grid gap-1 text-sm">
                        תיאור המחלוקת
                        <textarea
                          name="reason"
                          minLength={10}
                          maxLength={3000}
                          className="min-h-20 rounded-lg border border-input bg-background p-3"
                        />
                      </label>
                      <button
                        type="submit"
                        className="h-10 rounded-lg border border-border px-4 text-sm font-semibold"
                      >
                        פתיחת מחלוקת
                      </button>
                    </form>
                  </>
                );
              })()}
            </div>
          ) : null}
        </section>
      ) : null}

      {request.statusHistory.length ? (
        <section className="mt-6 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold">היסטוריית הפנייה</h2>
          <ul className="mt-4 grid gap-2">
            {request.statusHistory.map((history) => (
              <li
                key={history.id}
                className="rounded-lg border border-border p-3 text-sm"
              >
                {history.next}
                {history.note ? ` — ${history.note}` : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {["NEW", "VIEWED", "CONTACT_REVEAL", "CONTACTED"].includes(
        request.status,
      ) ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <form action={reject}>
            <button
              type="submit"
              className="h-10 rounded-lg border border-border px-4 text-sm font-semibold"
            >
              דחיית הפנייה
            </button>
          </form>
          <form action={close}>
            <button
              type="submit"
              className="h-10 rounded-lg border border-border px-4 text-sm font-semibold"
            >
              סגירת הפנייה
            </button>
          </form>
        </div>
      ) : null}
    </main>
  );
}
