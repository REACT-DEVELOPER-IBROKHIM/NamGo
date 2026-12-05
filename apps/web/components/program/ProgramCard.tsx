"use client";

import type { ProgramItem } from "@namgo/shared";
import Image from "next/image";
import { RouteIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import type { SessionStatus } from "@/lib/program";
import { programPhoto } from "@/lib/program-photos";

export type CardShape = "hero" | "tall" | "short" | "square" | "wide";

type Props = { item: ProgramItem; status: SessionStatus; shape: CardShape; priority?: boolean };

// A search, not coordinates: the venues have no verified pins yet, and maps find them by name
const directionsUrl = (venue: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${venue}, Namangan`)}`;

const place = (item: ProgramItem) =>
  item.stage ? `${item.venueName} · ${item.stage}` : item.venueName;

// Photo sizes per shape, for next/image to pick the right width on a phone-width column
const SIZES: Record<CardShape, string> = {
  hero: "(max-width: 480px) 100vw, 448px",
  tall: "(max-width: 480px) 50vw, 224px",
  short: "(max-width: 480px) 50vw, 224px",
  square: "(max-width: 480px) 50vw, 224px",
  wide: "128px",
};

function Photo({ item, shape, priority }: Omit<Props, "status">) {
  const photo = programPhoto(item.act);
  if (!photo) return <div className="absolute inset-0 bg-pink-soft" />;
  return (
    <Image
      src={photo}
      alt=""
      fill
      placeholder="blur"
      preload={priority}
      sizes={SIZES[shape]}
      className="object-cover"
    />
  );
}

function TimeBadge({ item, tone }: { item: ProgramItem; tone: string }) {
  return (
    <time
      dateTime={`${item.date}T${item.startTime}`}
      className={`inline-flex shrink-0 rounded-pill px-2.5 py-1 text-time whitespace-nowrap tabular-nums ${tone}`}
    >
      {item.startTime}–{item.endTime}
    </time>
  );
}

// "On now" is the one state worth shouting; finished sessions just fade (see the article's opacity)
function NowBadge({ status }: { status: SessionStatus }) {
  const t = useT();
  if (status !== "now") return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-pill bg-coral px-2.5 py-1 text-badge uppercase text-ink">
      <span className="size-1.5 rounded-full bg-ink motion-safe:animate-pulse" />
      {t.program.now}
    </span>
  );
}

function DirectionsIcon({ item, className = "" }: { item: ProgramItem; className?: string }) {
  const t = useT();
  return (
    <a
      href={directionsUrl(item.venueName)}
      target="_blank"
      rel="noreferrer"
      aria-label={t.program.directionsTo(place(item))}
      className={`flex size-10 shrink-0 items-center justify-center rounded-pill bg-card text-ink transition-transform duration-150 ease-out motion-safe:active:scale-90 ${className}`}
    >
      <RouteIcon />
    </a>
  );
}

const fade = (status: SessionStatus) =>
  status === "past" ? "opacity-55 saturate-50" : "transition-opacity";

function Hero({ item, status, priority }: Omit<Props, "shape">) {
  const t = useT();
  return (
    <article
      aria-labelledby={`${item.slug}-title`}
      className={`on-dark relative isolate flex h-100 flex-col justify-end gap-2 overflow-hidden rounded-32 bg-festival p-5 text-on-dark ${fade(status)}`}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <Photo item={item} shape="hero" priority={priority} />
        <div className="absolute inset-0 bg-linear-to-t from-festival from-25% via-festival/80 via-50% to-transparent to-80%" />
      </div>
      <div className="absolute inset-x-5 top-5 flex flex-wrap items-center gap-2">
        <TimeBadge item={item} tone="bg-sun text-ink" />
        <span className="rounded-pill bg-ink/40 px-2.5 py-1 text-badge uppercase backdrop-blur-md">
          {t.program.headliner}
        </span>
        <NowBadge status={status} />
      </div>
      {item.performer && (
        <p className="text-eyebrow uppercase text-on-festival-muted">{item.performer}</p>
      )}
      <h3 id={`${item.slug}-title`} className="font-display text-hero-title text-balance">
        {item.title}
      </h3>
      <p className="text-reason text-on-festival-muted">{item.description}</p>
      <a
        href={directionsUrl(item.venueName)}
        target="_blank"
        rel="noreferrer"
        className="group mt-2 flex h-13 items-center justify-between rounded-pill bg-card pr-1.5 pl-5 text-ink transition-transform duration-150 ease-out motion-safe:active:scale-[0.98]"
      >
        <span className="min-w-0 truncate text-button-md">{place(item)}</span>
        <span className="flex h-10 shrink-0 items-center gap-1.5 rounded-pill bg-ink px-4 text-button-md text-on-dark">
          <RouteIcon className="size-4.5" />
          {t.program.directions}
        </span>
      </a>
    </article>
  );
}

// Photo fills the card; text sits on a dark fade at the bottom
function Overlay({ item, status, shape }: Omit<Props, "priority">) {
  return (
    <article
      aria-labelledby={`${item.slug}-title`}
      className={`on-dark relative isolate flex h-full flex-col justify-end overflow-hidden rounded-28 bg-ink p-4 text-on-dark ${fade(status)}`}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <Photo item={item} shape={shape} />
        <div className="absolute inset-0 bg-linear-to-t from-ink/90 from-5% via-ink/40 via-45% to-transparent" />
      </div>
      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <div className="flex flex-col items-start gap-1.5">
          <TimeBadge item={item} tone="bg-card/90 text-ink backdrop-blur-md" />
          <NowBadge status={status} />
        </div>
        <DirectionsIcon item={item} />
      </div>
      <h3 id={`${item.slug}-title`} className="text-card-title text-balance">
        {item.title}
      </h3>
      {item.performer && <p className="mt-1 text-meta text-on-ink-muted">{item.performer}</p>}
      <p className="mt-1.5 truncate text-meta font-semibold">{place(item)}</p>
    </article>
  );
}

// White card, photo on top: the quieter shape beside a tall one
function Short({ item, status }: Omit<Props, "shape" | "priority">) {
  return (
    <article
      aria-labelledby={`${item.slug}-title`}
      className={`flex h-full flex-col overflow-hidden rounded-24 bg-card ${fade(status)}`}
    >
      <div className="relative h-22 flex-none">
        <Photo item={item} shape="short" />
        <DirectionsIcon item={item} className="absolute top-2 right-2 size-9" />
        <div className="absolute bottom-2 left-2">
          <NowBadge status={status} />
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col p-3">
        <TimeBadge item={item} tone="-ml-0.5 self-start bg-sun-soft text-ink" />
        <h3 id={`${item.slug}-title`} className="mt-1.5 line-clamp-2 text-card-title">
          {item.title}
        </h3>
        <p className="mt-auto truncate pt-1 text-meta text-ink-muted">{place(item)}</p>
      </div>
    </article>
  );
}

// Framed photo, like a print, with the text underneath
function Square({ item, status }: Omit<Props, "shape" | "priority">) {
  return (
    <article
      aria-labelledby={`${item.slug}-title`}
      className={`flex h-full flex-col rounded-28 bg-card p-2 ${fade(status)}`}
    >
      <div className="relative aspect-square overflow-hidden rounded-22">
        <Photo item={item} shape="square" />
        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-1">
          <TimeBadge item={item} tone="bg-card/90 text-ink backdrop-blur-md" />
          <DirectionsIcon item={item} className="size-9" />
        </div>
        <div className="absolute bottom-2 left-2">
          <NowBadge status={status} />
        </div>
      </div>
      <div className="px-1.5 pt-2.5 pb-1.5">
        <h3 id={`${item.slug}-title`} className="line-clamp-2 text-card-title">
          {item.title}
        </h3>
        {item.performer && (
          <p className="mt-1 line-clamp-1 text-meta text-ink-muted">{item.performer}</p>
        )}
        <p className="mt-1 truncate text-meta font-semibold text-coral-text">{place(item)}</p>
      </div>
    </article>
  );
}

// Full width but short: photo beside the text, for a session that would otherwise sit alone
function Wide({ item, status }: Omit<Props, "shape" | "priority">) {
  return (
    <article
      aria-labelledby={`${item.slug}-title`}
      className={`flex items-stretch gap-3.5 rounded-28 bg-card p-2 ${fade(status)}`}
    >
      <div className="relative size-32 flex-none overflow-hidden rounded-22">
        <Photo item={item} shape="wide" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-1.5 pr-1.5">
        <div className="flex items-center gap-1.5">
          <TimeBadge item={item} tone="-ml-0.5 bg-pink-soft text-ink" />
          <NowBadge status={status} />
        </div>
        <h3 id={`${item.slug}-title`} className="mt-2 line-clamp-2 text-card-title">
          {item.title}
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <p className="min-w-0 truncate text-meta text-ink-muted">{place(item)}</p>
          <DirectionsIcon item={item} className="size-9 bg-sand" />
        </div>
      </div>
    </article>
  );
}

export function ProgramCard({ shape, ...props }: Props) {
  switch (shape) {
    case "hero":
      return <Hero {...props} />;
    case "tall":
      return <Overlay {...props} shape="tall" />;
    case "short":
      return <Short {...props} />;
    case "square":
      return <Square {...props} />;
    case "wide":
      return <Wide {...props} />;
  }
}
