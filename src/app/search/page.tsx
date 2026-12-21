import type { Metadata } from "next";

import { PublicProfessionalCard } from "@/components/professionals/public-professional-card";
import { getPublicCategories, searchPublicProfessionals } from "@/modules/profiles/public";

export const instant = false;

export const metadata: Metadata = {
  title: "חיפוש בעלי מקצוע",
  description: "חיפוש בעלי מקצוע לפי תחום שירות ואזור פעילות",
};

type SearchPageProps = {
  searchParams: Promise<{
    query?: string;
    area?: string;
    category?: string;
    verified?: string;
  }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const [categories, professionals] = await Promise.all([
    getPublicCategories(),
    searchPublicProfessionals({
      query: params.query,
      area: params.area,
      category: params.category,
      verified: params.verified === "true",
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <h1 className="text-3xl font-bold">חיפוש בעלי מקצוע</h1>

      <form
        action="/search"
        className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]"
      >
        <input
          name="query"
          defaultValue={params.query ?? ""}
          placeholder="תחום או שירות"
          className="h-11 rounded-lg border border-input bg-background px-3"
        />
        <input
          name="area"
          defaultValue={params.area ?? ""}
          placeholder="עיר או אזור"
          className="h-11 rounded-lg border border-input bg-background px-3"
        />
        <select
          name="category"
          defaultValue={params.category ?? ""}
          className="h-11 rounded-lg border border-input bg-background px-3"
        >
          <option value="">כל התחומים</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          חיפוש
        </button>
        <label className="flex items-center gap-2 text-sm sm:col-span-2 lg:col-span-4">
          <input
            name="verified"
            type="checkbox"
            value="true"
            defaultChecked={params.verified === "true"}
          />
          בעלי מקצוע מאומתים בלבד
        </label>
      </form>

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
          לא נמצאו בעלי מקצוע התואמים לחיפוש.
        </p>
      )}
    </main>
  );
}
