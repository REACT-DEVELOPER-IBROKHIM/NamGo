import { BadgeIcon } from "@/components/icons";
import type { HotelBadgeKind } from "@/lib/hotels";
import { useT } from "@/lib/i18n/client";

/** Every kind is blue; its text tells them apart */
export function HotelBadge({ kind, className = "" }: { kind: HotelBadgeKind; className?: string }) {
  const t = useT();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill bg-hotel-badge py-1.5 pr-3 pl-2 text-button-md text-on-dark shadow-md ${className}`}
    >
      <BadgeIcon width={18} height={18} strokeWidth={2.4} />
      {t.hotel.badge[kind]}
    </span>
  );
}
