import type { TrendingItem } from "@namgo/shared";
import Image from "next/image";
import { TrendIcon } from "@/components/icons";
import { AddToTripButton } from "@/components/trip/AddToTripButton";
import { dishPhoto } from "@/lib/dish-photos";
import { cardPetalAt } from "./petals";

// Where the petal sits inside each card's art, per the mockup
const PETAL_POSITION = ["top-8.5 left-10", "top-2.5 left-6", "-top-5 left-7.5"];

export function TrendingRow({ items, title }: { items: TrendingItem[]; title: string }) {
  return (
    <section aria-labelledby="trending-title" className="pt-7.5">
      <h2 id="trending-title" className="px-5 pb-3.5 font-display text-section-title">
        {title}
      </h2>
      <ul className="flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 [scrollbar-width:none]">
        {items.map((item, i) => {
          const petal = cardPetalAt(i);
          const photo = dishPhoto(item.slug);
          return (
            <li
              key={item.slug}
              className="flex w-40 shrink-0 snap-start flex-col gap-2.5 rounded-24 bg-card p-3"
            >
              <div
                aria-hidden="true"
                className={`relative h-27.5 overflow-hidden rounded-16 ${petal.ground}`}
              >
                {photo ? (
                  // Petal ground shows while the blur placeholder loads
                  <Image
                    src={photo}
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
              <p className="flex items-center gap-1.5 text-badge tracking-normal text-coral-text">
                <TrendIcon />
                {item.label}
              </p>
              <p className="text-card-title">{item.dish}</p>
              <p className="text-meta text-ink-muted">{item.placeName}</p>
              <AddToTripButton pick={{ kind: "dish", slug: item.slug }} name={item.dish} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
