import Link from "next/link";
import { ArrowIcon, GuideIcon } from "@/components/icons";

// Compact on purpose: the festival hero stays the loudest thing on Home
export function GuideCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="px-5 pt-7.5">
      <Link
        href="/guide"
        className="flex items-center gap-3.5 rounded-24 bg-card p-4 transition-transform duration-150 ease-out motion-safe:active:scale-[0.98]"
      >
        <span className="flex size-11 flex-none items-center justify-center rounded-pill bg-coral-soft text-coral-text">
          <GuideIcon />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-card-title">{title}</span>
          <span className="block pt-0.5 text-meta text-ink-muted">{body}</span>
        </span>
        <ArrowIcon className="flex-none" />
      </Link>
    </div>
  );
}
