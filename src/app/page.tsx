import Link from "next/link";

import { PublicProfessionalCard } from "@/components/professionals/public-professional-card";
import {
  getPublicCategories,
  searchPublicProfessionals,
} from "@/modules/profiles/public";

export const instant = false;

export default async function Home() {
  const [categories, recommended] = await Promise.all([
    getPublicCategories(),
    searchPublicProfessionals({ verified: true }),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5">
      <header className="flex items-center justify-between border-b border-border py-5">
        <Link
          aria-label="המומחים — עמוד הבית"
          className="text-xl font-bold tracking-tight text-primary"
          href="/"
        >
          המומחים
        </Link>
        <nav className="flex items-center gap-2" aria-label="ניווט ראשי">
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-semibold"
          >
            התחברות
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            הרשמה
          </Link>
        </nav>
      </header>

      <section className="py-16 text-center sm:py-20">
        <p className="mb-5 text-sm font-semibold text-primary">
          פלטפורמה ישראלית לבעלי מקצוע
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          מוצאים את המומחה הנכון.
          <span className="block text-primary">בראש שקט.</span>
        </h1>

        <form
          action="/search"
          className="mx-auto mt-8 grid max-w-3xl gap-3 rounded-2xl border border-border bg-card p-3 text-right sm:grid-cols-[1fr_1fr_auto]"
        >
          <input
            name="query"
            placeholder="מה השירות שאתם צריכים?"
            className="h-12 rounded-lg border border-input bg-background px-4"
          />
          <input
            name="area"
            placeholder="עיר או אזור"
            className="h-12 rounded-lg border border-input bg-background px-4"
          />
          <button
            type="submit"
            className="h-12 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground"
          >
            חיפוש
          </button>
        </form>
      </section>

      <section className="py-8">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">קטגוריות פופולריות</h2>
          <Link href="/categories" className="text-sm font-semibold text-primary">
            כל הקטגוריות
          </Link>
        </div>
        {categories.length ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="rounded-xl border border-border bg-card p-5 text-center font-semibold hover:border-primary"
              >
                {category.name}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
            הקטגוריות יתעדכנו עם השלמת הגדרות המערכת.
          </p>
        )}
      </section>

      <section className="py-10">
        <h2 className="text-2xl font-bold">בעלי מקצוע מומלצים</h2>
        {recommended.length ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recommended.slice(0, 6).map((professional) => (
              <PublicProfessionalCard
                key={professional.id}
                professional={professional}
              />
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
            אין כרגע בעלי מקצוע מאומתים להצגה.
          </p>
        )}
      </section>

      <footer className="mt-auto border-t border-border py-5 text-center text-sm text-muted-foreground">
        © המומחים
      </footer>
    </main>
  );
}
