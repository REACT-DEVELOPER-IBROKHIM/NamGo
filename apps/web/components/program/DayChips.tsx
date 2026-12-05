"use client";

import { Fragment } from "react";
import type { FestivalDay } from "@/lib/format";
import { useT } from "@/lib/i18n/client";

type Props = {
  days: FestivalDay[];
  selected: string;
  today: string;
  onSelect: (day: string) => void;
};

// Keeps the chosen day in view: on open it may be day 30 of 50, far off to the right.
// Module-level so its identity is stable: React calls it only when the ref moves to another chip
function centre(chip: HTMLButtonElement | null) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  chip?.scrollIntoView({
    inline: "center",
    block: "nearest",
    behavior: reduce ? "instant" : "smooth",
  });
}

export function DayChips({ days, selected, today, onSelect }: Props) {
  const t = useT();

  return (
    <nav aria-label={t.program.days}>
      <ul className="flex snap-x gap-2 overflow-x-auto scroll-px-5 px-5 py-1 [scrollbar-width:none]">
        {days.map((day, i) => {
          const { date, weekday, day: number, month } = day;
          const isSelected = date === selected;
          const isToday = date === today;
          const startsMonth = i === 0 || number === 1;
          return (
            <Fragment key={date}>
              {/* A month marker before the 1st, so a long run of numbers stays readable */}
              {startsMonth && (
                <li
                  aria-hidden="true"
                  className="flex flex-none items-center text-badge uppercase text-ink-muted [writing-mode:vertical-rl] rotate-180"
                >
                  {month}
                </li>
              )}
              <li className="flex-none snap-start">
                <button
                  ref={isSelected ? centre : undefined}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${weekday} ${number} ${month}${isToday ? `, ${t.program.today}` : ""}`}
                  onClick={() => onSelect(date)}
                  className={`relative flex h-18 w-14 flex-col items-center justify-center gap-0.5 rounded-20 transition-[background-color,transform] duration-200 ease-out motion-safe:active:scale-95 ${
                    isSelected ? "on-dark bg-festival text-on-dark" : "bg-card text-ink"
                  }`}
                >
                  <span
                    className={`text-badge uppercase ${isSelected ? "text-on-festival-muted" : "text-ink-muted"}`}
                  >
                    {isToday ? t.program.today : weekday}
                  </span>
                  <span className="font-display text-stat-value tabular-nums">{number}</span>
                  {isToday && (
                    <span className="absolute bottom-1.5 size-1.5 rounded-full bg-coral" />
                  )}
                </button>
              </li>
            </Fragment>
          );
        })}
      </ul>
    </nav>
  );
}
