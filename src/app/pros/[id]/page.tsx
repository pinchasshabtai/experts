import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getPublicProfessional } from "@/modules/profiles/public";

export const instant = false;

type ProfessionalPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: ProfessionalPageProps): Promise<Metadata> {
  const { id } = await params;
  const professional = await getPublicProfessional(id);

  if (!professional) {
    return { title: "בעל מקצוע לא נמצא" };
  }

  return {
    title: professional.businessName ?? "בעל מקצוע",
    description:
      professional.description?.slice(0, 160) ??
      "פרופיל בעל מקצוע בפלטפורמת המומחים",
  };
}

export default async function ProfessionalPage({
  params,
}: ProfessionalPageProps) {
  const { id } = await params;
  const professional = await getPublicProfessional(id);

  if (!professional) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10">
      <article className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-5">
          <div>
            <h1 className="text-3xl font-bold">
              {professional.businessName ?? "בעל מקצוע"}
            </h1>
            {professional.verificationStatus === "APPROVED" ? (
              <p className="mt-2 text-sm font-semibold text-primary">
                בעל מקצוע מאומת
              </p>
            ) : null}
          </div>
          {professional.profileImageUrl ? (
            <div
              role="img"
              aria-label="תמונת בעל המקצוע"
              style={{ backgroundImage: `url("${professional.profileImageUrl}")` }}
              className="h-24 w-24 rounded-2xl bg-cover bg-center"
            />
          ) : null}
        </div>

        {professional.description ? (
          <p className="mt-6 whitespace-pre-line leading-8 text-muted-foreground">
            {professional.description}
          </p>
        ) : null}

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border p-4">
            <dt className="text-sm text-muted-foreground">ניסיון</dt>
            <dd className="mt-1 font-bold">
              {professional.yearsExperience} שנים
            </dd>
          </div>
          <div className="rounded-xl border border-border p-4">
            <dt className="text-sm text-muted-foreground">אזורי פעילות</dt>
            <dd className="mt-1 font-bold">
              {professional.areas
                .map((area) => area.city ?? area.region)
                .join(", ") || "לא הוגדר"}
            </dd>
          </div>
        </dl>

        {professional.services.length ? (
          <section className="mt-6">
            <h2 className="text-xl font-bold">שירותים</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {professional.services.map((service) => (
                <li
                  key={service.title}
                  className="rounded-lg border border-border p-3 text-sm"
                >
                  {service.title}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mt-8 rounded-xl bg-secondary p-5">
          <p className="text-sm font-medium text-secondary-foreground">
            כדי ליצור קשר עם בעל המקצוע יש לעבור לתהליך פנייה מאובטח.
            פרטי התקשרות מוצגים רק לאחר יצירת פנייה והרשאה מתאימה.
          </p>
          <a
            href={`/pros/${professional.id}/request`}
            className="mt-4 inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            שליחת פנייה
          </a>
        </div>
      </article>
    </main>
  );
}
