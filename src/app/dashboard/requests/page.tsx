import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";

export const instant = false;

export default async function CustomerRequestsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if (session.user.role !== "CUSTOMER") {
    redirect("/dashboard");
  }

  const requests = await prisma.serviceRequest.findMany({
    where: { customerId: session.user.id },
    include: {
      professionalProfile: {
        select: { businessName: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <h1 className="text-3xl font-bold">הפניות שלי</h1>
      {requests.length ? (
        <div className="mt-6 grid gap-4">
          {requests.map((request) => (
            <Link
              key={request.id}
              href={`/dashboard/requests/${request.id}`}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">{request.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {request.professionalProfile.businessName ?? "בעל מקצוע"}
                  </p>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                  {request.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-6 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          עדיין לא נשלחו פניות.
        </p>
      )}
    </main>
  );
}
