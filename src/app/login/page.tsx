import { redirect } from "next/navigation";

import { auth, signIn } from "@/auth";

export const instant = false;

async function loginWithGoogle() {
  "use server";
  await signIn("google", { redirectTo: "/onboarding" });
}

export default async function LoginPage() {
  const session = await auth();

  if (session?.user) {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-5">
      <section className="w-full rounded-2xl border border-border bg-card p-7 text-center">
        <h1 className="text-2xl font-bold">כניסה למומחים</h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          התחברו באמצעות חשבון Google מאובטח.
        </p>
        <form action={loginWithGoogle} className="mt-6">
          <button
            type="submit"
            className="h-12 w-full rounded-xl bg-primary px-5 text-base font-semibold text-primary-foreground"
          >
            התחברו עם Google
          </button>
        </form>
      </section>
    </main>
  );
}
