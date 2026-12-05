"use client";

import type { AgendaDay, AgendaItem, EventCategory } from "@namgo/shared";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useT } from "@/lib/i18n/client";
import { tabKeyTarget } from "@/lib/tab-keys";
import { useReducedMotion } from "@/lib/useReducedMotion";

const ICON: Record<EventCategory, string> = {
  festival: "🌸",
  concert: "🎵",
  exhibition: "🖼",
  sport: "🏅",
  food: "🍽",
  other: "✨",
};

/** Date chips that slide sideways, and the chosen day's program below */
export function AgendaView({
  days,
  labels,
  initial,
}: {
  days: AgendaDay[];
  /** Per day, formatted on the server: browsers' Uzbek date data is incomplete */
  labels: { top: string; date: string }[];
  initial: number;
}) {
  const t = useT();
  const id = useId();
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState(initial);
  const chips = useRef<HTMLDivElement>(null);

  // Keeps the chosen chip in view, including the starting one, which may be far to the right
  useEffect(() => {
    chips.current?.querySelectorAll('[role="tab"]')[selected]?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [selected, reduceMotion]);

  function onKeyDown(e: KeyboardEvent) {
    const next = tabKeyTarget(e.key, selected, days.length - 1);
    if (next === null) return;
    e.preventDefault();
    setSelected(next);
    chips.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  const day = days[selected];
  return (
    <>
      <div
        ref={chips}
        role="tablist"
        aria-label={t.agenda.days}
        onKeyDown={onKeyDown}
        className="flex snap-x gap-2 overflow-x-auto scroll-px-5 px-5 py-1 [scrollbar-width:none]"
      >
        {days.map(({ date }, i) => (
          <button
            key={date}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === selected}
            aria-controls={`${id}-panel`}
            tabIndex={i === selected ? 0 : -1}
            onClick={() => setSelected(i)}
            className={`flex min-w-18 flex-none cursor-pointer snap-start flex-col items-center rounded-20 px-3.5 py-2.5 transition-colors duration-150 ${
              i === selected ? "bg-ink text-on-dark" : "bg-card text-ink"
            }`}
          >
            <span
              className={`text-meta ${i === selected ? "text-on-ink-muted" : "text-ink-muted"}`}
            >
              {labels[i].top}
            </span>
            <span className="text-card-title">{labels[i].date}</span>
          </button>
        ))}
      </div>

      <ol
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${selected}`}
        className="flex flex-col gap-2.5 px-5 pt-5"
      >
        {day.items.map((item) => (
          <li key={item.slug}>
            <AgendaRow item={item} />
          </li>
        ))}
      </ol>
    </>
  );
}

function AgendaRow({ item }: { item: AgendaItem }) {
  return (
    <div className="flex gap-3">
      <div className="w-13 flex-none pt-3.5">
        <time className="block text-time">{item.start}</time>
        {item.end && <time className="block text-meta text-ink-muted">{item.end}</time>}
      </div>
      <div className="min-w-0 flex-1 rounded-22 bg-card p-4">
        <h2 className="text-card-title">
          <span aria-hidden="true">{ICON[item.category]} </span>
          {item.title}
        </h2>
        <p className="mt-1 text-meta text-ink-muted">{item.venue}</p>
      </div>
    </div>
  );
}
