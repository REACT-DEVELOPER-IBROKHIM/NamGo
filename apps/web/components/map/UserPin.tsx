import { useT } from "@/lib/i18n/client";

/** A person waving from a round pin. Takes no space, so it never blocks a tap on a hotel */
export function UserPin() {
  const t = useT();
  return (
    <span className="pointer-events-none absolute block">
      <span className="sr-only">{t.map.youAreHere}</span>
      <span className="absolute block size-8 -translate-1/2 rounded-full bg-festival/40 motion-safe:animate-ping" />
      <span className="map-person absolute grid size-8 -translate-1/2 place-items-center rounded-full border-2 border-card bg-festival text-on-dark shadow-md">
        <svg aria-hidden="true" width={18} height={21} viewBox="0 0 40 46" fill="currentColor">
          <circle cx={16} cy={16} r={7} />
          <path d="M4 42V35Q4 26 13 26H23Q28 26 28 31V42Z" />
          <path
            d="M25 30L32 19V7"
            fill="none"
            stroke="currentColor"
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="map-arm origin-[25px_30px]"
          />
        </svg>
      </span>
    </span>
  );
}
