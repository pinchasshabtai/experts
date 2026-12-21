import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import {
  updateCustomerProfile,
  updateProfessionalProfile,
  addProfessionalService,
  deleteProfessionalService,
  addServiceArea,
  deleteServiceArea,
  uploadVerificationDocument,
} from "@/modules/profiles/actions";

export const instant = false;

export default async function ProfilePage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (!session.user.role) {
    redirect("/onboarding");
  }

  if (session.user.role === "CUSTOMER") {
    const profile = await prisma.customerProfile.findUnique({
      where: { userId: session.user.id },
    });

    return (
      <main className="mx-auto w-full max-w-3xl px-5 py-10">
        <h1 className="text-3xl font-bold">פרופיל לקוח</h1>
        <form
          action={updateCustomerProfile}
          className="mt-6 grid gap-4 rounded-xl border border-border bg-card p-5"
        >
          <label className="grid gap-2 text-sm font-medium">
            שם מלא
            <input
              name="name"
              defaultValue={session.user.name ?? ""}
              className="h-11 rounded-lg border border-input bg-background px-3"
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            טלפון
            <input
              name="phone"
              type="tel"
              defaultValue={profile?.phone ?? ""}
              className="h-11 rounded-lg border border-input bg-background px-3"
            />
          </label>
          <button
            type="submit"
            className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            שמירת פרופיל
          </button>
        </form>
      </main>
    );
  }

  if (session.user.role !== "PROFESSIONAL") {
    redirect("/dashboard");
  }

  const profile = await prisma.professionalProfile.findUnique({
    where: { userId: session.user.id },
    include: {
      services: { orderBy: { title: "asc" } },
      areas: { orderBy: { region: "asc" } },
      documents: { orderBy: { createdAt: "desc" } },
    },
  });

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10">
      <h1 className="text-3xl font-bold">פרופיל בעל מקצוע</h1>

      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">פרטי העסק</h2>
        <form action={updateProfessionalProfile} className="mt-5 grid gap-4">
          <label className="grid gap-2 text-sm font-medium">
            שם העסק
            <input
              name="businessName"
              defaultValue={profile?.businessName ?? ""}
              className="h-11 rounded-lg border border-input bg-background px-3"
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            תיאור העסק
            <textarea
              name="description"
              defaultValue={profile?.description ?? ""}
              className="min-h-28 rounded-lg border border-input bg-background p-3"
              maxLength={3000}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              טלפון
              <input
                name="phone"
                type="tel"
                defaultValue={profile?.phone ?? ""}
                className="h-11 rounded-lg border border-input bg-background px-3"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              WhatsApp
              <input
                name="whatsapp"
                type="tel"
                defaultValue={profile?.whatsapp ?? ""}
                className="h-11 rounded-lg border border-input bg-background px-3"
              />
            </label>
          </div>
          <label className="grid gap-2 text-sm font-medium sm:max-w-40">
            שנות ניסיון
            <input
              name="yearsExperience"
              type="number"
              min={0}
              max={80}
              defaultValue={profile?.yearsExperience ?? 0}
              className="h-11 rounded-lg border border-input bg-background px-3"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                name="displayPhone"
                type="checkbox"
                defaultChecked={profile?.displayPhone ?? false}
              />
              אפשר להציג טלפון לאחר חשיפה
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                name="displayWhatsapp"
                type="checkbox"
                defaultChecked={profile?.displayWhatsapp ?? false}
              />
              אפשר להציג WhatsApp לאחר חשיפה
            </label>
          </div>
          <button
            type="submit"
            className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            שמירת פרטי העסק
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">שירותים</h2>
        <form action={addProfessionalService} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            name="title"
            placeholder="שם השירות"
            className="h-11 rounded-lg border border-input bg-background px-3"
            required
          />
          <input
            name="description"
            placeholder="תיאור קצר"
            className="h-11 rounded-lg border border-input bg-background px-3"
          />
          <button
            type="submit"
            className="h-11 rounded-lg bg-secondary px-4 text-sm font-semibold text-secondary-foreground"
          >
            הוספה
          </button>
        </form>
        <ul className="mt-4 grid gap-2">
          {profile?.services.map((service) => (
            <li key={service.id} className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <strong>{service.title}</strong>
                {service.description ? (
                  <p className="mt-1 text-sm text-muted-foreground">{service.description}</p>
                ) : null}
              </div>
              <form action={deleteProfessionalService.bind(null, service.id)}>
                <button type="submit" className="text-sm text-red-700">הסרה</button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">אזורי פעילות</h2>
        <form action={addServiceArea} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            name="region"
            placeholder="אזור"
            className="h-11 rounded-lg border border-input bg-background px-3"
            required
          />
          <input
            name="city"
            placeholder="עיר (אופציונלי)"
            className="h-11 rounded-lg border border-input bg-background px-3"
          />
          <button
            type="submit"
            className="h-11 rounded-lg bg-secondary px-4 text-sm font-semibold text-secondary-foreground"
          >
            הוספה
          </button>
        </form>
        <ul className="mt-4 flex flex-wrap gap-2">
          {profile?.areas.map((area) => (
            <li key={area.id} className="flex items-center gap-3 rounded-full border border-border px-3 py-2 text-sm">
              {area.city ? `${area.city}, ` : ""}{area.region}
              <form action={deleteServiceArea.bind(null, area.id)}>
                <button type="submit" aria-label={`הסרת ${area.region}`} className="text-red-700">×</button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-bold">אימות בעל מקצוע</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          סטטוס נוכחי: {profile?.verificationStatus ?? "NOT_STARTED"}
        </p>
        <form action={uploadVerificationDocument} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            name="documentType"
            placeholder="סוג המסמך"
            className="h-11 rounded-lg border border-input bg-background px-3"
            required
          />
          <input
            name="file"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            className="h-11 rounded-lg border border-input bg-background px-3 py-2"
            required
          />
          <button
            type="submit"
            className="h-11 rounded-lg bg-secondary px-4 text-sm font-semibold text-secondary-foreground"
          >
            העלאה
          </button>
        </form>
        <ul className="mt-4 grid gap-2">
          {profile?.documents.map((document) => (
            <li key={document.id} className="rounded-lg border border-border p-3 text-sm">
              <strong>{document.documentType}</strong>
              <span className="mr-2 text-muted-foreground">— {document.status}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
