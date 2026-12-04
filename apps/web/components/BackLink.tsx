import type { Route } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { BackIcon } from "./icons";

// A real href rather than history.back(), so it still works when the page is opened from a shared link
export async function BackLink<T extends string>({ href }: { href: Route<T> }) {
  const t = await getT();
  return (
    <Link
      href={href}
      aria-label={t.nav.back}
      className="flex size-11 items-center justify-center rounded-pill bg-card text-ink"
    >
      <BackIcon />
    </Link>
  );
}
