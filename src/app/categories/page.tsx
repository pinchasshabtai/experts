import type { Metadata } from "next";
import Link from "next/link";

import { getPublicCategories } from "@/modules/profiles/public";

export const instant = false;

export const metadata: Metadata = {
  title: "קטגוריות שירות",
  description: "עיון בכל תחומי השירות במומחים",
};

export default async function CategoriesPage() {
  const categories = await getPublicCategories();

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <h1 className="text-3xl font-bold">קטגוריות שירות</h1>
      {categories.length ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              className="rounded-xl border border-border bg-card p-5 font-semibold hover:border-primary"
            >
              {category.name}
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-6 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          עדיין לא הוגדרו קטגוריות פעילות.
        </p>
      )}
    </main>
  );
}
