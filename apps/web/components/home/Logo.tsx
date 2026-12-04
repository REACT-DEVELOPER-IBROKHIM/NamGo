import type { CSSProperties } from "react";

// Four petals around a green center, from the mockup. --tx/--ty point each petal at the center,
// so the pull-to-refresh loader can fold them in and out
const PETALS = [
  { place: "top-0 left-2.25", color: "bg-coral", tx: "0px", ty: "9px" },
  { place: "top-2.25 left-4.5", color: "bg-pink", tx: "-9px", ty: "0px" },
  { place: "top-4.5 left-2.25", color: "bg-coral", tx: "0px", ty: "-9px" },
  { place: "top-2.25 left-0", color: "bg-pink", tx: "9px", ty: "0px" },
];

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative size-7.5 ${className}`}>
      {PETALS.map(({ place, color, tx, ty }) => (
        <span
          key={place}
          className={`logo-petal absolute size-3 rounded-full ${place} ${color}`}
          style={{ "--tx": tx, "--ty": ty } as CSSProperties}
        />
      ))}
      <span className="absolute top-2.75 left-2.75 size-2 rounded-full bg-festival" />
    </div>
  );
}
