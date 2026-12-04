import type { ChatMessage } from "./store.ts";

export type GuideMood = "idle" | "listening" | "thinking" | "happy" | "serious";

/** How long the face beams after a fresh answer before settling back to idle */
export const HAPPY_MS = 2500;

export type MoodInput = {
  pending: boolean;
  hasDraft: boolean;
  last?: ChatMessage;
  lastReplyAt?: number;
};

// Kept pure (no store, no clock) so it runs under node --test and every face reads the same rules
export function guideMood(
  { pending, hasDraft, last, lastReplyAt }: MoodInput,
  now: number,
): GuideMood {
  if (pending) return "thinking";
  const reply = last?.role === "guide" && !last.failed ? last.reply : undefined;
  // Before listening: an emergency answer keeps its tone even while the user types
  if (reply?.card?.kind === "contacts") return "serious";
  if (hasDraft) return "listening";
  if (reply && lastReplyAt !== undefined && now - lastReplyAt < HAPPY_MS) return "happy";
  return "idle";
}
