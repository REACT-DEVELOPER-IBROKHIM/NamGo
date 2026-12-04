"use client";

import type { ReactNode, SVGProps } from "react";
import type { GuideMood } from "@/lib/assistant/mood";
import { useReducedMotion } from "@/lib/useReducedMotion";

// Same commands in every outline, so the browser can morph between them: the "living line"
const OUTLINES = [
  "M50 5 C77 4 96 22 95 50 C95 78 76 96 49 95 C22 95 4 77 5 50 C6 23 24 6 50 5Z",
  "M52 3 C80 6 97 25 94 52 C92 79 73 97 47 94 C20 93 3 74 6 47 C8 21 26 4 52 3Z",
  "M48 6 C75 2 94 20 96 48 C97 76 78 94 51 96 C24 97 6 79 4 52 C3 25 22 8 48 6Z",
  "M51 4 C79 5 95 24 95 51 C94 77 75 95 50 96 C23 96 5 76 5 49 C5 22 23 4 51 4Z",
];
const MORPH = [...OUTLINES, OUTLINES[0]].join(";");
const EASE = Array(OUTLINES.length).fill(".45 0 .55 1").join(";");

const EYE = 1.3; // eyes 30% over the base drawing
const MOUTH = 1 + (EYE - 1) * 0.9; // grows a touch less, so the eyes stay dominant

const line = { fill: "none", stroke: "var(--color-ink)", strokeLinecap: "round" } as const;

// A pill eye with a shine; y sits 3 higher than drawn, for room above the mouth
function Eye({ x, y, h = 13 }: { x: number; y: number; h?: number }) {
  const w = 8 * EYE;
  const height = h * EYE;
  const top = y - 3;
  return (
    <g className="face-eye">
      <rect
        x={x - w / 2}
        y={top - height / 2}
        width={w}
        height={height}
        rx={w / 2}
        fill="var(--color-ink)"
      />
      <circle cx={x + w * 0.18} cy={top - height * 0.25} r={w * 0.2} fill="#fff" />
    </g>
  );
}

const Mouth = ({ d, width = 4 }: { d: string; width?: number }) => (
  <g transform={`translate(0 3) translate(50 64) scale(${MOUTH}) translate(-50 -64)`}>
    <path d={d} {...line} strokeWidth={width} />
  </g>
);

const Eyes = ({ h, y = 46 }: { h?: number; y?: number }) => (
  <>
    <Eye x={38} y={y} h={h} />
    <Eye x={62} y={y} h={h} />
  </>
);

const SMILE = "M41 62 Q50 70 59 62";

const MOODS: Record<GuideMood, () => ReactNode> = {
  idle: () => (
    <>
      <g className="face-look">
        <Eyes />
      </g>
      <Mouth d={SMILE} />
    </>
  ),
  // Eyes drop toward the composer
  listening: () => (
    <>
      <g transform="translate(0 4)">
        <Eyes />
      </g>
      <Mouth d={SMILE} />
    </>
  ),
  happy: () => (
    <>
      <path d="M31 45 Q38 36 45 45 M55 45 Q62 36 69 45" {...line} strokeWidth={4.5} />
      <Mouth d="M39 60 Q50 73 61 60" width={4.5} />
      <ellipse cx="27" cy="59" rx="6" ry="3.5" fill="var(--color-pink)" opacity=".55" />
      <ellipse cx="73" cy="59" rx="6" ry="3.5" fill="var(--color-pink)" opacity=".55" />
    </>
  ),
  thinking: () => (
    <>
      <g transform="translate(4 -4)">
        <Eyes h={11} />
      </g>
      <Mouth d="M45 65 L56 63" />
    </>
  ),
  serious: () => (
    <>
      <Eyes h={10} y={47} />
      <path d="M31 32 L44 34 M69 32 L56 34" {...line} strokeWidth={3.5} />
      <Mouth d="M43 64 L57 64" />
    </>
  ),
};

type Props = SVGProps<SVGSVGElement> & {
  mood?: GuideMood;
  /** Blinks, glances and breathes; static faces (older chat avatars) stay still */
  live?: boolean;
};

export function GuideFace({ mood = "idle", live = false, className = "", ...props }: Props) {
  const reduced = useReducedMotion();
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      data-live={live || undefined}
      className={`guide-face overflow-visible ${className}`}
      {...props}
    >
      <path d={OUTLINES[0]} fill="#fffaf5" stroke="var(--color-coral)" strokeWidth={5.5}>
        {live && !reduced && (
          <animate
            attributeName="d"
            dur="2.4s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines={EASE}
            values={MORPH}
          />
        )}
      </path>
      {/* Keyed so a new mood fades in rather than snapping */}
      <g key={mood} className="face-mood">
        {MOODS[mood]()}
      </g>
    </svg>
  );
}
