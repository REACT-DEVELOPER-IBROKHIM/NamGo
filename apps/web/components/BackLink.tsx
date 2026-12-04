import type { Route } from "next";
import Link from "next/link";
import { BackIcon } from "./icons";

// A real href rather than history.back(), so it still works when the page is opened from a shared link
export function BackLink<T extends string>({ href }: { href: Route<T> }) {
  return (
    <Link
      href={href}
      aria-label="Back"
      className="flex size-11 items-center justify-center rounded-pill bg-card text-ink"
    >
      <BackIcon />
    </Link>
  );
}
