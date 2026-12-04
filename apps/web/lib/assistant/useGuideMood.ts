import { useEffect, useState } from "react";
import { type GuideMood, guideMood, HAPPY_MS } from "./mood";
import { useGuideStore } from "./store";

export function useGuideMood(): GuideMood {
  const pending = useGuideStore((s) => s.pending);
  const hasDraft = useGuideStore((s) => s.hasDraft);
  const last = useGuideStore((s) => s.messages.at(-1));
  const lastReplyAt = useGuideStore((s) => s.lastReplyAt);
  // Bumped once when the happy window closes, so the face settles back to idle
  const [, setTick] = useState(0);

  useEffect(() => {
    if (lastReplyAt === undefined) return;
    const left = lastReplyAt + HAPPY_MS - Date.now();
    if (left <= 0) return;
    const timer = setTimeout(() => setTick((n) => n + 1), left);
    return () => clearTimeout(timer);
  }, [lastReplyAt]);

  return guideMood({ pending, hasDraft, last, lastReplyAt }, Date.now());
}
