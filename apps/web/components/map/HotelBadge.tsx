import { BadgeIcon } from "@/components/icons";
import type { HotelBadgeKind } from "@/lib/hotels";
import { useT } from "@/lib/i18n/client";

export function HotelBadge({ kind, className = "" }: { kind: HotelBadgeKind; className?: string }) {
  const t = useT();
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-meta font-bold ${
        kind === "pick" ? "bg-festival text-on-dark" : "bg-sun text-ink"
      } ${className}`}
    >
      <BadgeIcon />
      {t.hotel.badge[kind]}
    </span>
  );
}
