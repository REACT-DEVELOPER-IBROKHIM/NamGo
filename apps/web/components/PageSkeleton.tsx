import { getT } from "@/lib/i18n/server";

// Neutral shimmer blocks shaped like a heading and cards; real screens can bring their own
export async function PageSkeleton() {
  const t = await getT();
  return (
    <div role="status" aria-label={t.common.loading} className="animate-pulse px-5 pt-5">
      <div className="h-3.5 w-32 rounded-pill bg-line" />
      <div className="mt-3 h-8 w-56 rounded-16 bg-line" />
      <div className="mt-6 h-44 rounded-32 bg-line" />
      <div className="mt-3 h-20 rounded-22 bg-line" />
      <div className="mt-3 h-20 rounded-22 bg-line" />
    </div>
  );
}
