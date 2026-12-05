export const STEPS = ["when", "who", "pace", "budget", "food"] as const;
export type Step = (typeof STEPS)[number];
