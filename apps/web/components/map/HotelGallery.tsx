import type { Hotel } from "@namgo/shared";
import { type ComponentType, type SVGProps, useEffect, useRef, useState } from "react";
import { BackIcon, ChevronIcon, CloseIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { HotelPhoto } from "./HotelPhoto";
import { ZoomArea } from "./ZoomArea";

type HotelGalleryProps = {
  // Restaurants open it too
  hotel: Pick<Hotel, "name" | "images">;
  startIndex: number;
  onClose: () => void;
  /** Shown for a photo that fails to load */
  Fallback?: ComponentType<SVGProps<SVGSVGElement>>;
};

const ARROW =
  "absolute top-1/2 hidden size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-card text-ink disabled:invisible pointer-fine:grid";

/** Whoever opens this adds a history entry first, so the browser's Back button closes it */
export function HotelGallery({ hotel, startIndex, onClose, Fallback }: HotelGalleryProps) {
  const { name, images } = hotel;
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(startIndex);

  function show(i: number, behavior: ScrollBehavior = "auto") {
    list.current?.scrollTo({ left: i * list.current.clientWidth, behavior });
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: only runs when the gallery opens
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    show(startIndex, "instant");
  }, []);

  useEffect(() => {
    window.addEventListener("popstate", onClose);
    return () => window.removeEventListener("popstate", onClose);
  }, [onClose]);

  return (
    <dialog
      ref={dialog}
      aria-label={name}
      onClose={() => window.history.back()}
      onKeyDown={(event) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        show(index + step);
      }}
      className="fixed inset-0 h-dvh max-h-none w-full max-w-none touch-pan-x touch-pan-y overflow-hidden bg-ink text-on-dark"
    >
      <ul
        ref={list}
        onScroll={({ currentTarget: { scrollLeft, clientWidth } }) =>
          setIndex(Math.round(scrollLeft / clientWidth))
        }
        className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] motion-safe:scroll-smooth"
      >
        {images.map((image, i) => (
          <li key={image.url} className="size-full flex-none snap-start snap-always">
            <ZoomArea isActive={i === index}>
              <HotelPhoto
                image={image}
                alt={`${name}, ${i + 1}/${images.length}`}
                isFullSize
                Fallback={Fallback}
                className="size-full"
              />
            </ZoomArea>
          </li>
        ))}
      </ul>
      <p className="absolute top-[max(16px,env(safe-area-inset-top))] left-4 flex h-11 items-center rounded-pill bg-ink-raised px-4 text-button-md">
        {index + 1} / {images.length}
      </p>
      <button
        type="button"
        aria-label={t.hotel.close}
        onClick={() => dialog.current?.close()}
        className="absolute top-[max(16px,env(safe-area-inset-top))] right-4 grid size-11 cursor-pointer place-items-center rounded-full bg-card text-ink"
      >
        <CloseIcon />
      </button>
      <button
        type="button"
        aria-label={t.hotel.previousPhoto}
        disabled={index === 0}
        onClick={() => show(index - 1)}
        className={`${ARROW} left-4`}
      >
        <BackIcon />
      </button>
      <button
        type="button"
        aria-label={t.hotel.nextPhoto}
        disabled={index === images.length - 1}
        onClick={() => show(index + 1)}
        className={`${ARROW} right-4`}
      >
        <ChevronIcon />
      </button>
    </dialog>
  );
}
