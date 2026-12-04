"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useTransition } from "react";
import { useT } from "@/lib/i18n/client";
import { Logo } from "./Logo";

const TRIGGER = 72; // px of visible pull that refreshes on release
const MAX_PULL = 140; // the pull resists more the closer it gets to this
const HOLD = 64; // px kept open while refreshing
const MIN_SPIN_MS = 700; // so a fast refresh still reads as one, not a flicker

// Finger travel → visible pull: 1:1 at first, then stiffer, never past MAX_PULL. ~150px of travel reaches TRIGGER
const resist = (dy: number) => MAX_PULL * (1 - 1 / (dy / MAX_PULL + 1));

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Drawn through CSS variables, not state, so a drag doesn't re-render the page each frame
function draw(root: HTMLElement, pull: number, open = Math.min(pull / TRIGGER, 1)) {
  root.style.setProperty("--pull", `${pull}px`);
  root.style.setProperty("--open", String(open));
}

export function PullToRefresh({ children }: { children: ReactNode }) {
  const t = useT();
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let start: { x: number; y: number } | null = null;
    let pull = 0;
    let vertical: boolean | null = null; // decided on the first move, so sideways swipes on carousels never pull

    const onStart = (e: TouchEvent) => {
      // An open sheet (like the currency converter) owns its own drags
      const busy = root.dataset.refreshing !== undefined || document.querySelector("dialog:modal");
      if (window.scrollY > 0 || busy || e.touches.length > 1) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      vertical = null;
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      vertical ??= Math.abs(dy) > Math.abs(dx);
      if (!vertical) {
        start = null;
        return;
      }
      pull = dy > 0 ? resist(dy) : 0;
      root.dataset.dragging = "";
      draw(root, pull);
    };
    const onEnd = () => {
      if (!start) return;
      start = null;
      delete root.dataset.dragging;
      if (pull >= TRIGGER) {
        draw(root, HOLD, 1);
        startTransition(async () => {
          router.refresh();
          await sleep(MIN_SPIN_MS);
        });
      } else {
        draw(root, 0);
      }
      pull = 0;
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [router]);

  // Slide back once the refreshed page is in
  useEffect(() => {
    if (!refreshing && rootRef.current) draw(rootRef.current, 0);
  }, [refreshing]);

  return (
    <div
      ref={rootRef}
      className="pull-refresh relative"
      data-refreshing={refreshing ? "" : undefined}
    >
      <div className="pull-indicator absolute inset-x-0 top-0 flex justify-center">
        <Logo className="pull-logo" />
        <span role="status" className="sr-only">
          {refreshing ? t.home.refreshing : ""}
        </span>
      </div>
      <div className="pull-content">{children}</div>
    </div>
  );
}
