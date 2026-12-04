const PETALS = [
  { angle: 0, color: "fill-coral" },
  { angle: 60, color: "fill-pink" },
  { angle: 120, color: "fill-sun" },
  { angle: 180, color: "fill-coral" },
  { angle: 240, color: "fill-pink" },
  { angle: 300, color: "fill-sun" },
];

// Opens, then folds into the tab's icon when a tab becomes active. The motion is in globals.css
export function TabFlower() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="tab-flower absolute inset-0 size-full overflow-visible"
    >
      {PETALS.map(({ angle, color }) => (
        <ellipse
          key={angle}
          cx="12"
          cy="5.5"
          rx="3.6"
          ry="5.5"
          className={color}
          transform={`rotate(${angle} 12 12)`}
        />
      ))}
      <circle cx="12" cy="12" r="3" className="fill-ink" />
    </svg>
  );
}
