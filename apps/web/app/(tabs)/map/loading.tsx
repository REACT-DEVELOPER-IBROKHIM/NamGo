import { MapSkeleton } from "@/components/map/MapSkeleton";

export default function MapLoading() {
  return (
    <div
      role="status"
      aria-label="Loading map"
      className="fixed inset-0 mx-auto max-w-app overflow-hidden"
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
