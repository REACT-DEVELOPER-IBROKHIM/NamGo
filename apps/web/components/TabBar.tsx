"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ComponentType, type CSSProperties, type SVGProps, useState } from "react";
import { useT } from "@/lib/i18n/client";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { LiveGuideFace } from "./guide/LiveGuideFace";
import { ExploreIcon, MapIcon, TripIcon } from "./icons";
import { TabFlower } from "./TabFlower";

type Tab = {
  href: Route;
  label: keyof Dictionary["nav"];
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** The pill lights up on this tab, marking it as the AI's space */
  glow?: boolean;
  /** Overrides the icon's size in both states; the Guide's face runs larger so it reads */
  iconSize?: string;
};

const TABS: Tab[] = [
  { href: "/", label: "explore", Icon: ExploreIcon },
  { href: "/map", label: "map", Icon: MapIcon },
  { href: "/trip", label: "trip", Icon: TripIcon },
  { href: "/guide", label: "guide", Icon: LiveGuideFace, glow: true, iconSize: "size-7" },
];

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

export function TabBar() {
  const pathname = usePathname();
  const t = useT();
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
      aria-label={t.nav.main}
      className="tab-bar on-dark fixed inset-x-0 transition-[opacity,translate] duration-200 bottom-[max(20px,env(safe-area-inset-bottom))] mx-auto max-w-app px-4"
    >
      {/* isolate keeps the pill above the bar but under the icons; overflow keeps the Guide glow inside the bar */}
      <ul className="relative isolate flex overflow-hidden h-17 items-center justify-around rounded-pill bg-ink px-2">
        {TABS.map(({ href, label, Icon, iconSize }, i) => {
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
                <span
                  className={`tab-icon relative ${iconSize ?? (current ? "size-5" : "size-5.5")}`}
                >
                  {current && previous !== null && <TabFlower />}
                  <Icon width="100%" height="100%" />
                </span>
                <span
                  className={`tab-label grid ${current ? "grid-cols-[1fr]" : "grid-cols-[0fr] opacity-0"}`}
                >
                  <span className="overflow-hidden whitespace-nowrap">
                    <span className="pl-2">{t.nav[label]}</span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
        <li
          aria-hidden="true"
          data-direction={previous !== null && active < previous ? "left" : "right"}
          data-glow={TABS[active]?.glow || undefined}
          style={{ "--pill-left": active, "--pill-right": active } as CSSProperties}
          className="tab-pill absolute inset-y-2.5 -z-10 rounded-24 bg-sand"
        />
      </ul>
    </nav>
  );
}
