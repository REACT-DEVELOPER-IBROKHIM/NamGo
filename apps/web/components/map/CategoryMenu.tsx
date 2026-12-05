"use client";

import { type ComponentType, type SVGProps, useEffect, useId, useRef, useState } from "react";
import { AtmIcon, BedIcon, LandmarkIcon, PlacesIcon, RestaurantIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import type { MapCategory } from "@/lib/map-store";
import { PIN_COLORS } from "./pin-colors";

type Category = { id: MapCategory; Icon: ComponentType<SVGProps<SVGSVGElement>> };

const CATEGORIES: Category[] = [
  { id: "hotels", Icon: BedIcon },
  { id: "restaurants", Icon: RestaurantIcon },
  { id: "sights", Icon: LandmarkIcon },
  { id: "atms", Icon: AtmIcon },
];

// A button's width plus the gap after it, in pixels. Follows size-11 and gap-2
const STEP = 44 + 8;

const circle =
  "grid size-11 cursor-pointer place-items-center rounded-full border-2 border-card shadow-md";

type CategoryMenuProps = {
  category: MapCategory;
  onChange: (category: MapCategory) => void;
};

// One places button. The categories slide out of it one after another, and back into it
export function CategoryMenu({ category, onChange }: CategoryMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const listId = useId();
  const t = useT();

  // Tapping anywhere else, the map included, puts the categories away
  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={menu} className="absolute top-4 left-4 flex gap-2">
      <button
        type="button"
        aria-label={t.map.places}
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((open) => !open)}
        // Above the categories, so they slide out from under it
        className={`relative z-1 ${circle} transition-colors duration-300 ${
          isOpen ? "bg-festival text-on-dark" : "bg-card"
        }`}
      >
        <PlacesIcon width={20} height={20} />
      </button>
      <div id={listId} inert={!isOpen} className="flex gap-2">
        {CATEGORIES.map(({ id, Icon }, i) => (
          <button
            key={id}
            type="button"
            aria-label={t.map[id]}
            aria-pressed={id === category}
            onClick={() => {
              onChange(id);
              setIsOpen(false);
            }}
            style={{
              // Closed, every category hides behind the places button
              transform: isOpen ? "none" : `translateX(${-(i + 1) * STEP}px) scale(0.5)`,
              // The nearest comes out first and goes back last
              transitionDelay: `${(isOpen ? i : CATEGORIES.length - 1 - i) * 50}ms`,
            }}
            className={`${circle} transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
              isOpen ? "opacity-100" : "opacity-0"
              // Each wears its pins' color, so the menu is also the map's legend
            } ${id === category ? "bg-festival text-on-dark" : `${PIN_COLORS[id]} text-ink`}`}
          >
            <Icon width={20} height={20} />
          </button>
        ))}
      </div>
    </div>
  );
}
