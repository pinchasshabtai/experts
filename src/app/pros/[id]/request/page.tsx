import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { getPublicProfessional } from "@/modules/profiles/public";
import { createServiceRequestAndRedirect } from "@/modules/requests/actions";

export const instant = false;

type RequestPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CreateRequestPage({ params }: RequestPageProps) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if (session.user.role !== "CUSTOMER") {
    redirect("/dashboard");
  }

  const { id } = await params;
  const professional = await getPublicProfessional(id);
  if (!professional) {
    redirect("/search");
  }

  const submitRequest = createServiceRequestAndRedirect.bind(null, id);

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <h1 className="text-3xl font-bold">שליחת פנייה</h1>
      <p className="mt-2 text-muted-foreground">
        ל{professional.businessName ?? "בעל המקצוע"}
      </p>

      <form
        action={submitRequest}
        className="mt-6 grid gap-4 rounded-xl border border-border bg-card p-5"
      >
        <label className="grid gap-2 text-sm font-medium">
          כותרת הפנייה
          <input
            name="title"
            minLength={3}
            maxLength={160}
            className="h-11 rounded-lg border border-input bg-background px-3"
            required
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          תיאור העבודה
          <textarea
            name="description"
            minLength={10}
            maxLength={3000}
            className="min-h-36 rounded-lg border border-input bg-background p-3"
            required
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-medium">
            עיר
            <input
              name="city"
              maxLength={120}
              className="h-11 rounded-lg border border-input bg-background px-3"
            />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            אזור
            <input
              name="region"
              maxLength={120}
              className="h-11 rounded-lg border border-input bg-background px-3"
            />
          </label>
        </div>
        <label className="grid gap-2 text-sm font-medium">
          מועד רצוי
          <input
            name="preferredDate"
            type="date"
            className="h-11 rounded-lg border border-input bg-background px-3"
          />
        </label>
        <button
          type="submit"
          className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          שליחה
        </button>
      </form>
    </main>
  );
}
