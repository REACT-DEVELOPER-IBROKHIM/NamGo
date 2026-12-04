import { MapSkeleton } from "@/components/map/MapSkeleton";
import { getT } from "@/lib/i18n/server";

export default async function MapLoading() {
  const t = await getT();
  return (
    <div
      role="status"
      aria-label={t.common.loading}
      className="fixed inset-0 mx-auto max-w-app touch-none overflow-hidden"
    >
      <MapSkeleton hasPins />
      <div className="absolute top-4 left-4 flex gap-2">
        <div className="size-11 rounded-full bg-card shadow-md" />
        <div className="size-11 rounded-full bg-card shadow-md" />
      </div>
      <div className="absolute top-4 right-4 h-10 w-22 rounded-pill bg-card shadow-md" />
    </div>
  );
}
