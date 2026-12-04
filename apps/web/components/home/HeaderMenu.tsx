import type { ReactNode } from "react";
import { CheckIcon } from "@/components/icons";

export type MenuOption = { label: string; selected?: boolean; soon?: boolean };

type Props = { id: string; label: string; icon: ReactNode; title: string; options: MenuOption[] };

// Native popover: opens, closes on outside tap or Esc, and stays a server component with no JS
export function HeaderMenu({ id, label, icon, title, options }: Props) {
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        className="flex size-10 items-center justify-center rounded-pill border-[1.5px] border-ink transition-transform duration-150 ease-out motion-safe:active:scale-95"
      >
        {icon}
      </button>
      {/* Top layer ignores the app column, so line it up with the column's right edge by hand */}
      <div
        id={id}
        popover="auto"
        className="inset-auto top-17 right-[max(20px,calc((100vw-var(--container-app))/2+20px))] m-0 w-56 rounded-22 bg-card p-2 text-ink shadow-[0_8px_30px_rgb(20_20_20/0.12)]"
      >
        <p className="px-3 pt-2 pb-1 text-eyebrow uppercase text-ink-muted">{title}</p>
        <ul>
          {options.map((option) => (
            <li
              key={option.label}
              aria-current={option.selected ? "true" : undefined}
              className="flex h-11 items-center justify-between rounded-16 px-3 text-label"
            >
              <span className={option.soon ? "text-ink-muted" : undefined}>{option.label}</span>
              {option.selected && <CheckIcon />}
              {option.soon && <span className="text-meta text-ink-muted">Soon</span>}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
