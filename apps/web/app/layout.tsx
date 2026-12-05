import type { Metadata, Viewport } from "next";
import { Onest, Unbounded } from "next/font/google";
import type { ReactNode } from "react";
import { TripHydrator } from "@/components/trip/TripHydrator";
import { LocaleProvider } from "@/lib/i18n/client";
import { getLocale, getT } from "@/lib/i18n/server";
import "./globals.css";

// Cyrillic subsets for Russian and Uzbek Cyrillic
const onest = Onest({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--font-onest",
});

const unbounded = Unbounded({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--font-unbounded",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: "NamGo", template: "%s · NamGo" },
    description: t.meta.description,
  };
}

// cover lets the tab bar sit above the home indicator via env(safe-area-inset-bottom)
export const viewport: Viewport = {
  themeColor: "#f5f3ef",
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${onest.variable} ${unbounded.variable}`}>
      <body>
        <LocaleProvider locale={locale}>
          <TripHydrator />
          <div className="mx-auto min-h-dvh max-w-app">{children}</div>
        </LocaleProvider>
      </body>
    </html>
  );
}
