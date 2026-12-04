"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { useT } from "@/lib/i18n/client";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { ExploreIcon, MapIcon, TripIcon } from "./icons";

type Tab = {
  href: Route;
  label: keyof Dictionary["nav"];
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

const TABS: Tab[] = [
  { href: "/", label: "explore", Icon: ExploreIcon },
  { href: "/map", label: "map", Icon: MapIcon },
  { href: "/trip", label: "trip", Icon: TripIcon },
];

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

export function TabBar() {
  const pathname = usePathname();
  const t = useT();

  return (
    <nav
      aria-label={t.nav.main}
      className="on-dark fixed inset-x-0 bottom-[max(20px,env(safe-area-inset-bottom))] mx-auto max-w-app px-4"
    >
      <ul className="flex h-17 items-center justify-around rounded-pill bg-ink px-2">
        {TABS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              {/* Active tab shows its label in a pill; the rest are icon-only with the label kept for screen readers */}
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "flex h-12 items-center gap-2 rounded-24 bg-sand px-4.5 text-button-md font-bold text-ink"
                    : "flex size-12 items-center justify-center rounded-24 text-sand"
                }
              >
                <Icon width={active ? 20 : 22} height={active ? 20 : 22} />
                <span className={active ? undefined : "sr-only"}>{t.nav[label]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
