import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PublicProfessionalCard } from "@/components/professionals/public-professional-card";
import {
  getPublicCategory,
  searchPublicProfessionals,
} from "@/modules/profiles/public";

export const instant = false;

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getPublicCategory(slug);

  if (!category) {
    return { title: "קטגוריה לא נמצאה" };
  }

  return {
    title: category.name,
    description: `בעלי מקצוע בתחומי ${category.name} באתר המומחים`,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = await getPublicCategory(slug);

  if (!category) {
    notFound();
  }

  const professionals = await searchPublicProfessionals({ category: slug });

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <h1 className="text-3xl font-bold">{category.name}</h1>
      {professionals.length ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {professionals.map((professional) => (
            <PublicProfessionalCard
              key={professional.id}
              professional={professional}
            />
          ))}
        </div>
      ) : (
        <p className="mt-6 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          אין כרגע בעלי מקצוע פעילים בקטגוריה זו.
        </p>
      )}
    </main>
  );
}
