type Petal = { ground: string; petal: string; shape: string };

// Pairings from the mockup (ground, petal color, petal shape), cycled by position. Decoration only.
const CARD_PETALS: Petal[] = [
  { ground: "bg-coral-soft", petal: "bg-coral", shape: "rounded-full" },
  { ground: "bg-sun-soft", petal: "bg-sun", shape: "rounded-[90px_0]" },
  { ground: "bg-pink-soft", petal: "bg-pink", shape: "rounded-b-full" },
];

// Rows use bolder pairings so small tiles still read at a glance
const ROW_PETALS: Petal[] = [
  { ground: "bg-festival", petal: "bg-coral", shape: "rounded-full" },
  { ground: "bg-pink-soft", petal: "bg-ink", shape: "rounded-[30px_0]" },
  { ground: "bg-sun-soft", petal: "bg-festival", shape: "rounded-b-full" },
];

export const cardPetalAt = (index: number) => CARD_PETALS[index % CARD_PETALS.length];
export const rowPetalAt = (index: number) => ROW_PETALS[index % ROW_PETALS.length];
