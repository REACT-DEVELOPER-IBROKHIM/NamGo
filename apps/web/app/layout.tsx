import type { Metadata } from "next";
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
  title: "NamGo",
  description: "Plan your tour of Namangan",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${onest.variable} ${unbounded.variable}`}>
      <body>{children}</body>
    </html>
  );
}
