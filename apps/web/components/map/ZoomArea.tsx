import { type ReactNode, useEffect, useRef } from "react";

const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;

/**
 * Pinch or double-tap to zoom. The browser's own zoom would enlarge the whole page,
 * and the map behind swallows the pinch that would undo it.
 */
export function ZoomArea({ isActive, children }: { isActive: boolean; children: ReactNode }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    const content = contentRef.current;
    if (!isActive || !area || !content) return;

    let zoom = 1;
    let pinch: { distance: number; zoom: number } | null = null;

    // Keeps the point under the fingers in place
    function zoomTo(target: number, clientX: number, clientY: number) {
      if (!area || !content) return;
      const next = Math.min(Math.max(target, 1), MAX_ZOOM);
      const box = area.getBoundingClientRect();
      const x = clientX - box.left;
      const y = clientY - box.top;
      const left = ((area.scrollLeft + x) * next) / zoom - x;
      const top = ((area.scrollTop + y) * next) / zoom - y;
      content.style.width = content.style.height = `${next * 100}%`;
      area.scrollTo(left, top);
      zoom = next;
    }

    function onTouch(event: TouchEvent) {
      const [a, b] = event.touches;
      if (!a || !b) {
        pinch = null;
        return;
      }
      event.preventDefault();
      const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      pinch ??= { distance, zoom };
      zoomTo(
        (pinch.zoom * distance) / pinch.distance,
        (a.clientX + b.clientX) / 2,
        (a.clientY + b.clientY) / 2,
      );
    }

    const onDoubleClick = (event: MouseEvent) =>
      zoomTo(zoom > 1 ? 1 : DOUBLE_TAP_ZOOM, event.clientX, event.clientY);

    const controller = new AbortController();
    // React's touch listeners are passive, so they can't stop the page from scrolling
    const options = { passive: false, signal: controller.signal };
    area.addEventListener("touchstart", onTouch, options);
    area.addEventListener("touchmove", onTouch, options);
    area.addEventListener("touchend", onTouch, options);
    area.addEventListener("touchcancel", onTouch, options);
    area.addEventListener("dblclick", onDoubleClick, options);
    return () => {
      controller.abort();
      zoomTo(1, 0, 0);
    };
  }, [isActive]);

  return (
    <div ref={areaRef} className="size-full overflow-auto [scrollbar-width:none]">
      <div ref={contentRef} className="size-full">
        {children}
      </div>
    </div>
  );
}
