import type { Metadata, Viewport } from "next";
import { Onest, Unbounded } from "next/font/google";
import type { ReactNode } from "react";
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

export const metadata: Metadata = {
  title: { default: "NamGo", template: "%s · NamGo" },
  description: "Plan your tour of Namangan",
};

// cover lets the tab bar sit above the home indicator via env(safe-area-inset-bottom)
export const viewport: Viewport = {
  themeColor: "#f5f3ef",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${onest.variable} ${unbounded.variable}`}>
      <body>
        <div className="mx-auto min-h-dvh max-w-app">{children}</div>
      </body>
    </html>
  );
}
