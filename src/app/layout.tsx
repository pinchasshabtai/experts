import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "המומחים — מוצאים את המומחה הנכון",
    template: "%s | המומחים",
  },
  description: "המומחים — מוצאים את המומחה הנכון. בראש שקט.",
  openGraph: {
    title: "המומחים",
    description: "מוצאים את המומחה הנכון. בראש שקט.",
    locale: "he_IL",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="he" dir="rtl" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
