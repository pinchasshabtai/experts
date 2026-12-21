import Link from "next/link";

import type { PublicProfessional } from "@/modules/profiles/public";

export function PublicProfessionalCard({
  professional,
}: {
  professional: PublicProfessional;
}) {
  const areas = professional.areas
    .map((area) => area.city ?? area.region)
    .filter((value, index, values) => values.indexOf(value) === index)
    .slice(0, 3);

  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">
            {professional.businessName ?? "בעל מקצוע"}
          </h2>
          {professional.verificationStatus === "APPROVED" ? (
            <p className="mt-1 text-sm font-medium text-primary">מאומת</p>
          ) : null}
        </div>
        {professional.profileImageUrl ? (
          <div
            role="img"
            aria-label="תמונת בעל המקצוע"
            style={{ backgroundImage: `url("${professional.profileImageUrl}")` }}
            className="h-16 w-16 rounded-xl bg-cover bg-center"
          />
        ) : (
          <div className="h-16 w-16 rounded-xl bg-secondary" />
        )}
      </div>

      {professional.description ? (
        <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted-foreground">
          {professional.description}
        </p>
      ) : null}

      <p className="mt-4 text-sm">
        ניסיון: {professional.yearsExperience} שנים
      </p>

      {professional.services.length ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {professional.services.map((service) => service.title).join(" · ")}
        </p>
      ) : null}

      {areas.length ? (
        <p className="mt-2 text-sm text-muted-foreground">
          אזורי פעילות: {areas.join(", ")}
        </p>
      ) : null}

      <Link
        href={`/pros/${professional.id}`}
        className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
      >
        צפייה בפרופיל
      </Link>
    </article>
  );
}
