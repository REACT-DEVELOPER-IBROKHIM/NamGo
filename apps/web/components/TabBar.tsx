"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ComponentType, type CSSProperties, type SVGProps, useState } from "react";
import { ExploreIcon, MapIcon, TripIcon } from "./icons";
import { TabFlower } from "./TabFlower";

type Tab = { href: Route; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> };

const TABS: Tab[] = [
  { href: "/", label: "Explore", Icon: ExploreIcon },
  { href: "/map", label: "Map", Icon: MapIcon },
  { href: "/trip", label: "My trip", Icon: TripIcon },
];

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

export function TabBar() {
  const pathname = usePathname();
  const active = TABS.findIndex(({ href }) => isActive(pathname, href));
  // previous stays null until the first switch, so nothing animates on page load
  const [tabs, setTabs] = useState<{ active: number; previous: number | null }>({
    active,
    previous: null,
  });
  if (tabs.active !== active) setTabs({ active, previous: tabs.active });
  const { previous } = tabs;

  return (
    <nav
      aria-label="Main"
      className="on-dark fixed inset-x-0 bottom-[max(20px,env(safe-area-inset-bottom))] mx-auto max-w-app px-4"
    >
      {/* isolate keeps the pill above the bar but under the icons */}
      <ul className="relative isolate flex h-17 items-center justify-around rounded-pill bg-ink px-2">
        {TABS.map(({ href, label, Icon }, i) => {
          const current = i === active;
          return (
            <li key={href}>
              {/* Active tab shows its label; the rest are icon-only with the label kept for screen readers */}
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                style={{ anchorName: `--tab-${i}` }}
                className={`tab flex h-12 items-center rounded-24 text-button-md font-bold ${
                  current ? "px-4.5 text-ink" : "px-3.25 text-sand"
                }`}
              >
                <span className={`tab-icon relative ${current ? "size-5" : "size-5.5"}`}>
                  {current && previous !== null && <TabFlower />}
                  <Icon width="100%" height="100%" />
                </span>
                <span
                  className={`tab-label grid ${current ? "grid-cols-[1fr]" : "grid-cols-[0fr] opacity-0"}`}
                >
                  <span className="overflow-hidden whitespace-nowrap">
                    <span className="pl-2">{label}</span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
        <li
          aria-hidden="true"
          data-direction={previous !== null && active < previous ? "left" : "right"}
          style={{ "--pill-left": active, "--pill-right": active } as CSSProperties}
          className="tab-pill absolute inset-y-2.5 -z-10 rounded-24 bg-sand"
        />
      </ul>
    </nav>
  );
}
