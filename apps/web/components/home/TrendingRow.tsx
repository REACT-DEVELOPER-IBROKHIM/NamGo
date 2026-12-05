import type { TripPick } from "@namgo/shared";
import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { RouteIcon, TrendIcon } from "@/components/icons";
import { AddToTripButton } from "@/components/trip/AddToTripButton";
import { cardPetalAt } from "./petals";

// Where the petal sits inside each card's art, per the mockup
const PETAL_POSITION = ["top-8.5 left-10", "top-2.5 left-6", "-top-5 left-7.5"];

/** One card: a dish and where to eat it, or a place and where it is */
export type TrendingCard = {
  slug: string;
  label: string;
  title: string;
  meta: string;
  photo?: StaticImageData;
  /** Where the directions button goes, on Yandex Maps */
  mapUrl: string;
  /** Set on dish cards: shows "Add to my trip" */
  pick?: TripPick;
};

export function TrendingRow({
  id,
  title,
  cards,
  directions,
  icon,
}: {
  id: string;
  title: string;
  /** Shown before the title */
  icon?: ReactNode;
  cards: TrendingCard[];
  /** The button's label */
  directions: string;
}) {
  return (
    <section aria-labelledby={id} className="pt-7.5">
      <h2 id={id} className="flex items-center gap-1 px-5 pb-3.5 font-display text-section-title">
        {icon}
        {title}
      </h2>
      <ul className="flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 [scrollbar-width:none]">
        {cards.map((card, i) => {
          const petal = cardPetalAt(i);
          return (
            <li
              key={card.slug}
              className="relative flex w-40 shrink-0 snap-start flex-col gap-2.5 rounded-24 bg-card p-3"
            >
              <div
                aria-hidden="true"
                className={`relative h-27.5 overflow-hidden rounded-16 ${petal.ground}`}
              >
                {card.photo ? (
                  // Petal ground shows while the blur placeholder loads
                  <Image
                    src={card.photo}
                    alt=""
                    fill
                    placeholder="blur"
                    sizes="136px"
                    className="object-cover"
                  />
                ) : (
                  <>
                    <div
                      className={`absolute size-22.5 ${PETAL_POSITION[i % PETAL_POSITION.length]} ${petal.shape} ${petal.petal}`}
                    />
                    <div className="absolute right-3 bottom-3 size-6.5 rounded-full bg-ink" />
                  </>
                )}
              </div>
              <p className="flex items-center gap-1.5 text-badge tracking-normal text-trend">
                <TrendIcon />
                {card.label}
              </p>
              <p className="text-card-title">{card.title}</p>
              <p className="text-meta text-ink-muted">{card.meta}</p>
              {/* On the photo's corner, so dish cards stay as tall as place cards */}
              {card.pick && (
                <AddToTripButton
                  pick={card.pick}
                  name={card.title}
                  tone="photo"
                  className="absolute top-5 right-5"
                />
              )}
              {/* mt-auto lines the buttons up when titles wrap to different heights */}
              <div className="mt-auto flex flex-col gap-2">
                <a
                  href={card.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-10 items-center justify-center gap-1.5 rounded-pill bg-sand text-button-md transition-colors duration-150 hover:bg-line"
                >
                  <RouteIcon />
                  {directions}
                  <span className="sr-only">: {card.title}</span>
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
