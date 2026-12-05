import type { CitySpot } from "@namgo/shared";
import { RouteIcon } from "@/components/icons";
import { spotPhoto } from "@/lib/spot-photos";
import { yandexFor } from "@/lib/yandex-maps";
import { RowThumb } from "./RowThumb";

/** Looks like an event row, but opens the way there on Yandex Maps */
export function SpotRow({ spot, index }: { spot: CitySpot; index: number }) {
  return (
    <a
      href={yandexFor(spot)}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center gap-3.5 rounded-22 bg-card p-3 transition-transform duration-150 ease-out motion-safe:active:scale-[0.98]"
    >
      <RowThumb photo={spotPhoto(spot.slug)} index={index} />
      <div className="min-w-0 flex-1">
        <p className="text-card-title">{spot.name}</p>
        <p className="mt-0.5 truncate text-meta text-ink-muted">
          {spot.kind} · {spot.area}
        </p>
      </div>
      <RouteIcon className="flex-none" />
    </a>
  );
}
