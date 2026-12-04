import type { ReactNode } from "react";
import { CheckIcon } from "@/components/icons";

export type MenuOption = {
  label: string;
  selected?: boolean;
  /** Language of the label itself, for screen readers */
  lang?: string;
  /** Server action run when the option is picked; without one the row is informational */
  action?: () => Promise<void>;
};

type Props = { id: string; label: string; icon: ReactNode; title: string; options: MenuOption[] };

const ROW = "flex h-11 w-full items-center justify-between rounded-16 px-3 text-label";

function OptionContent({ option }: { option: MenuOption }) {
  return (
    <>
      <span lang={option.lang}>{option.label}</span>
      {option.selected && <CheckIcon />}
    </>
  );
}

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
            <li key={option.label} aria-current={option.selected ? "true" : undefined}>
              {/* A form per option so picking one works before (and without) client JS */}
              {option.action ? (
                <form action={option.action}>
                  <button
                    type="submit"
                    className={`${ROW} text-left transition-colors duration-150 hover:bg-sand`}
                  >
                    <OptionContent option={option} />
                  </button>
                </form>
              ) : (
                <div className={ROW}>
                  <OptionContent option={option} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
