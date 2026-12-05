"use client";

import type { TripTemplate } from "@namgo/shared";
import { useT } from "@/lib/i18n/client";

/** A ready-made trip. Tapping it arranges the days at once */
export function TemplateCard({
  template,
  disabled,
  onChoose,
}: {
  template: TripTemplate;
  disabled: boolean;
  onChoose: (template: TripTemplate) => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChoose(template)}
      className="flex min-h-12 w-full cursor-pointer flex-col gap-1 rounded-24 bg-card p-4 text-left transition-transform duration-150 ease-out disabled:opacity-60 motion-safe:active:scale-[0.98]"
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-plan-title">{template.title}</span>
        <span className="flex-none rounded-pill bg-sun-soft px-3 py-1 text-meta">
          {t.trip.templateDays(template.prefs.days ?? 2)}
        </span>
      </span>
      <span className="text-plan-body text-ink-body">{template.description}</span>
    </button>
  );
}
