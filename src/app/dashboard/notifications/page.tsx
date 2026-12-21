import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/modules/notifications/actions";

export const instant = false;

export default async function NotificationsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const notifications = await prisma.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">התראות</h1>
        <form action={markAllNotificationsRead}>
          <button
            type="submit"
            className="h-10 rounded-lg border border-border px-4 text-sm font-semibold"
          >
            סימון הכל כנקרא
          </button>
        </form>
      </div>
      {notifications.length ? (
        <div className="mt-6 grid gap-3">
          {notifications.map((notification) => {
            async function markRead(formData: FormData) {
              "use server";
              void formData;
              await markNotificationRead(notification.id);
            }
            return (
              <article
                key={notification.id}
                className="rounded-xl border border-border bg-card p-4"
              >
                <h2 className="font-bold">{notification.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {notification.body}
                </p>
                {notification.link ? (
                  <a
                    href={notification.link}
                    className="mt-3 inline-block text-sm font-semibold text-primary"
                  >
                    צפה בפרטים
                  </a>
                ) : null}
                {!notification.readAt ? (
                  <form action={markRead} className="mt-3">
                    <button
                      type="submit"
                      className="text-sm font-semibold"
                    >
                      סימון כנקרא
                    </button>
                  </form>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <p className="mt-6 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          אין התראות חדשות.
        </p>
      )}
    </main>
  );
}
