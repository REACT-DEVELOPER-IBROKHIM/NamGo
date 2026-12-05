"use client";

import type { TripDay } from "@namgo/shared";
import { type KeyboardEvent, useRef } from "react";
import { useLocale, useT } from "@/lib/i18n/client";
import { weekday } from "@/lib/trip/plan";

/** One large tab per day, "Day 1 · Sat"; arrow keys move between them */
export function DayTabs({
  days,
  selected,
  onSelect,
  idPrefix,
}: {
  days: TripDay[];
  selected: number;
  onSelect: (day: number) => void;
  idPrefix: string;
}) {
  const t = useT();
  const locale = useLocale();
  const list = useRef<HTMLDivElement>(null);

  function onKeyDown(e: KeyboardEvent) {
    const last = days.length - 1;
    const next =
      e.key === "ArrowRight"
        ? Math.min(selected + 1, last)
        : e.key === "ArrowLeft"
          ? Math.max(selected - 1, 0)
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    onSelect(next);
    list.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  return (
    <div
      ref={list}
      role="tablist"
      aria-label={t.trip.plan.days}
      onKeyDown={onKeyDown}
      className="flex gap-2 overflow-x-auto pb-1 print:hidden"
    >
      {days.map((day, i) => (
        <button
          key={day.date}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${i}`}
          aria-selected={i === selected}
          aria-controls={`${idPrefix}-day-${i}`}
          tabIndex={i === selected ? 0 : -1}
          onClick={() => onSelect(i)}
          className={`min-h-14 flex-none cursor-pointer rounded-pill px-5 text-plan-title ${
            i === selected ? "bg-ink text-on-dark" : "bg-card text-ink"
          }`}
        >
          {t.trip.plan.dayTab(i + 1, weekday(day.date, locale))}
        </button>
      ))}
    </div>
  );
}
