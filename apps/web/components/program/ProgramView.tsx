"use client";

import type { ProgramItem } from "@namgo/shared";
import { type ReactNode, useMemo, useRef, useState } from "react";
import type { FestivalDay } from "@/lib/format";
import { useT } from "@/lib/i18n/client";
import { sessionStatus } from "@/lib/program";
import { DayChips } from "./DayChips";
import { ProgramBlocks } from "./ProgramBlocks";

type Props = {
  days: FestivalDay[];
  initialDay: string;
  items: ProgramItem[];
  /** Today and the time in Namangan, from the server so it honours DEMO_TODAY */
  now: { date: string; time: string };
  /** Shown after the day's sessions: the next step once the visitor has browsed */
  action?: ReactNode;
};

// The whole program comes down once, so switching days is instant and needs no request
export function ProgramView({ days, initialDay, items, now, action }: Props) {
  const t = useT();
  const [day, setDay] = useState(initialDay);
  const listRef = useRef<HTMLDivElement>(null);

  const byDay = useMemo(() => Map.groupBy(items, (item) => item.date), [items]);
  const sessions = byDay.get(day) ?? [];
  const index = days.findIndex((d) => d.date === day);
  const isDemo = items.some((item) => item.source === "demo");

  const select = (next: string) => {
    setDay(next);
    // In the URL so a shared link or a reload opens the same day; replace, so Back still leaves the page
    window.history.replaceState(null, "", `?day=${next}`);
    // Once the chips are pinned, the new day should start from its top, not mid-list
    const list = listRef.current;
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: "start" });
  };

  return (
    <>
      <div className="sticky top-0 z-10 bg-sand pt-[calc(env(safe-area-inset-top)+8px)] pb-3">
        <DayChips days={days} selected={day} today={now.date} onSelect={select} />
      </div>

      <div ref={listRef} className="scroll-mt-28 px-4">
        <div className="px-1 pt-2 pb-4">
          <h2 className="font-display text-section-title first-letter:uppercase">
            {days[index]?.long}
          </h2>
          <p className="mt-1 text-meta text-ink-muted">
            {t.status.dayOf(index + 1, days.length)} · {t.program.count(sessions.length)}
          </p>
        </div>

        {sessions.length > 0 ? (
          // Keyed by day so the entrance animation replays on every switch
          <ProgramBlocks key={day} items={sessions} statusOf={(item) => sessionStatus(item, now)} />
        ) : (
          <p className="rounded-28 bg-card px-5 py-10 text-center text-body-lg text-ink-muted">
            {t.program.empty}
          </p>
        )}

        {action && <div className="pt-5">{action}</div>}

        {isDemo && <p className="px-1 pt-5 text-meta text-ink-muted">{t.program.demoNote}</p>}
      </div>
    </>
  );
}
