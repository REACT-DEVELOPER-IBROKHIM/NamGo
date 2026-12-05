import { BadgeIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";

/**
 * topRated: among the best Google and Yandex ratings. accredited: demo wording for Vercel
 * previews only, since the team has not checked these hotels. The map page picks which
 */
export type HotelBadgeKind = "topRated" | "accredited";

export function HotelBadge({ kind, className = "" }: { kind: HotelBadgeKind; className?: string }) {
  const t = useT();
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill bg-sun px-2.5 py-1 text-meta font-bold text-ink ${className}`}
    >
      <BadgeIcon />
      {t.hotel.badge[kind]}
    </span>
  );
}
