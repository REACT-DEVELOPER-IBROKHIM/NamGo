// Traced from the map's opening view on a 390x844 screen, so the real map fades in over matching shapes
const ROADS = [
  "M-200 285L0 243 115 222 250 205 330 200 390 165 600 40",
  "M115 222L210 320 290 405 330 490",
  "M-200 170L0 338 105 430 170 477 190 550 205 660",
  "M-200 455L0 450 120 430 210 320",
  "M170 477L258 368",
  "M-200 735L0 640 190 550 260 520 390 495 600 470",
  "M-200 790L0 730 205 660 390 660 600 655",
  "M10-200L3 155",
  "M150 60L250 135 325 205 390 285 600 480",
];
const CANAL = "M-200 480L0 552 50 575 180 517 250 460 320 450 390 395 600 250";
const TRAFFIC = [
  { road: ROADS[0], color: "stroke-coral" },
  { road: ROADS[2], color: "stroke-sun" },
  { road: ROADS[5], color: "stroke-pink" },
  { road: ROADS[6], color: "stroke-festival" },
  { road: ROADS[8], color: "stroke-coral" },
];
const PINS = [
  [59, 145],
  [135, 238],
  [180, 292],
  [58, 438],
  [120, 430],
  [345, 481],
  [347, 515],
  [189, 550],
  [155, 568],
  [76, 606],
];

type MapSkeletonProps = { hasPins?: boolean; isAnimated?: boolean };

/** Stays at a fixed size in the center, as the map does, and spills over the edges on bigger screens */
export function MapSkeleton({ hasPins = false, isAnimated = true }: MapSkeletonProps) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-sand">
      <svg
        aria-hidden="true"
        width={390}
        height={844}
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
        className="absolute top-1/2 left-1/2 max-w-none -translate-1/2 overflow-visible"
      >
        <path d={CANAL} strokeWidth={5} className="stroke-rail" />
        {ROADS.map((road) => (
          <path key={road} d={road} strokeWidth={9} className="stroke-card" />
        ))}
        {isAnimated &&
          TRAFFIC.map(({ road, color }, i) => (
            <path
              key={road}
              d={road}
              pathLength={100}
              strokeWidth={5}
              strokeDasharray="4 46"
              className={`map-traffic ${color}`}
              style={{ animationDuration: `${4 + i}s` }}
            />
          ))}
        {hasPins &&
          PINS.map(([x, y], i) => (
            <circle
              key={`${x},${y}`}
              cx={x}
              cy={y}
              r={15}
              strokeWidth={3}
              className="map-hop fill-coral stroke-card"
              style={{ animationDelay: `${i * 0.12}s` }}
            />
          ))}
      </svg>
    </div>
  );
}
