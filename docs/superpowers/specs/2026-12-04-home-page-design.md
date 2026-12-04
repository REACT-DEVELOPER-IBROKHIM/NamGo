# Home page (Explore tab): design

Status: approved 2026-12-04. No tests this round (decided by the team).
Visual reference: screen 1 ("Home") in `docs/design/namgo-app-design.html`. We build to that mockup.

## Intent

Home is the first screen of the demo (Context.md §11, step 1). Its job is to make the Flower Festival
the obvious first thing to tap, show that the city has more going on, and hint at food with a
trending row. Success: someone opening the app sees "LIVE NOW · Day 12 of 50" on the festival card
and taps through to the event or straight to "Plan my visit".

## Goals

- Build Home to match the mockup: header, title, festival hero card, "Trending now" carousel,
  "Also in the city" list, all above the existing tab bar.
- Real data from the API: events and trending items, seeded in MongoDB.
- The festival card shows the right state for "today": upcoming (countdown), live (day X of Y),
  or ended.
- A **demo clock** so the demo can show the festival as live even though the 2026 edition is over.

## Non-goals

- Event detail, plan and itinerary screens (stay as stubs).
- Date and category filters (Context.md §5.1); not in the mockup, later.
- Venue coordinates, images, the event program (`ProgramItem`), restaurants as places.
- Language switcher, accounts, the profile button, a "See all" trending page.

## Anti-goals

- **No invented real-world facts.** Real data comes only from Context.md §6. Anything else is
  fictional, looks fictional, and is stored with `source: "demo"`.
- **No hard-coded festival dates in logic.** Dates live in event data, and the logic only compares them.
- **Nothing competes with the festival card.** Other events stay small rows.

## Constraints

- Web and API deploy separately, in no fixed order: the API change is additive (two new endpoints,
  new types), and `/places` stays as it is.
- Only server code in `apps/web` calls the API (`lib/api.ts`, server-only).
- API: `.ts` import extensions, `import type`, no enums or parameter properties.
- Mobile-first: built and checked at phone width (the 480px `max-w-app` column).
- Tailwind with the existing tokens in `app/styles/tokens.css` only.

## Approaches considered (for the festival being over)

Today is 2026-12-04, and the 65th festival ran 2026-05-24 to 2026-07-12. Following the real calendar,
the card could never show "Live now".

- **A. Demo clock (picked).** Seed the real 2026 dates. The web app uses the real date unless
  `DEMO_TODAY` is set, in which case it treats that date as today. The data stays true, the demo
  shows "Live now", and every state can be previewed by changing one variable.
- **B. Seed a 2027 edition** with placeholder dates. Shows a countdown, but the dates are invented,
  and the "Live now" card in the mockup is never seen.
- **C. Real calendar only.** Honest, but the first screen of the demo says "Ended".

## Design

### Shared types (`packages/shared/src/index.ts`, added alongside `Place`)

```ts
export type EventCategory = "festival" | "concert" | "exhibition" | "sport" | "food" | "other";
export type DataSource = "verified" | "demo";

export type CityEvent = {
  slug: string;          // public id, e.g. "flower-festival-2026" (same pattern as Place)
  title: string;
  category: EventCategory;
  isFeatured: boolean;   // true only for the Flower Festival
  edition?: number;      // 65 → the big numeral on the hero card
  startDate: string;     // ISO date "YYYY-MM-DD", inclusive
  endDate: string;       // ISO date, inclusive
  venueName: string;     // display label; full Venue with coordinates comes later
  description: string;
  source: DataSource;
};

export type TrendingItem = {
  slug: string;
  dish: string;          // "Wedding plov"
  placeName: string;     // fictional for now, e.g. "Demo Plov House"
  label: string;         // "Hot this week", "Most saved", "Rising"
  rank: number;          // display order, ascending
  source: DataSource;
};
```

This is narrower than Context.md §8's `CityEvent`: `slug` instead of `id`, and `venueName` instead
of `venues`/`images`/`program`. The missing fields are added later, which is backward compatible.

### API (`apps/api`)

- `GET /events`: all events sorted by `startDate` ascending, then `slug`, without `_id`.
- `GET /trending`: all trending items sorted by `rank` ascending, without `_id`.
- Filtering by date happens in the web app, because "today" depends on the demo clock there and the
  data set is tiny.
- **Seed** (`src/seed.ts`), insert-only with `$setOnInsert` like places:
  - `flower-festival-2026`: verified. Title "65th International Flower Festival", category
    `festival`, featured, edition 65, 2026-05-24 to 2026-07-12, venue "Babur Park". The
    description uses only §6 facts.
  - 2 or 3 other events, all `source: "demo"`: "Opening car parade" (the tradition is verified, but
    the date and route are demo), "Fashion Week 2026" (part of the 2026 program, with demo dates and
    venue), "Evening concerts" (demo). Dates fall inside the festival window, so they show up on the
    demo date. Venue names that aren't verified are clearly generic ("City streets", "Festival grounds").
  - 3 trending items, all demo: Wedding plov, Tandir somsa, Kazan kabob, at fictional places whose
    names make it obvious they're fictional.

### Web (`apps/web`)

- **`lib/api.ts`:** add `getEvents()` and `getTrending()` next to `getPlaces()`.
- **`lib/clock.ts`:** `today(): string` returns `DEMO_TODAY` when it's set to a valid `YYYY-MM-DD`,
  otherwise the current date in `Asia/Tashkent`. An invalid `DEMO_TODAY` throws, so a typo can't
  silently fall back to the real date. Server-only.
- **`lib/event-status.ts`:** a pure function `eventStatus(event, today)` returns
  `{ kind: "upcoming", daysUntil }`, `{ kind: "live", day, totalDays }` or `{ kind: "ended" }`.
  It works on date strings (inclusive), with no timezone maths inside. Check: May 24 to Jul 12 is
  50 days, and Jun 4 is day 12.
- **Home (`app/(tabs)/page.tsx`):** fetches events and trending in parallel. The featured event
  becomes the hero; if there's no featured event, the hero is hidden. Other events are listed only
  when they haven't ended. Empty sections are hidden. Loading and errors use the existing
  `(tabs)` boundaries.
- **Components** (`components/home/`): `HomeHeader` (flower logo and wordmark, city as plain text),
  `FestivalHero`, `TrendingRow`, `EventRow`. They follow the mockup's sizes and tokens.
- **Hero card:**
  - The whole card links to `/events/[slug]`.
  - "Plan my visit" is a separate link to `/events/[slug]/plan`, stacked above the card link. A link
    inside a link isn't valid HTML.
  - Badge text: "LIVE NOW" plus "Day X of Y" when live, "Opens in N days" ("Opens tomorrow" for 1)
    when upcoming, and "Ended" when over.
  - Date line: "May 24 – Jul 12 · Babur Park".
- **Decoration:** the flower shapes and petal colours on cards are picked in code from the category
  and position in the list. They aren't stored in the database.
- **Dropped from the mockup:** the profile button (no accounts), the city button (one city, so it
  becomes plain text), and the "See all" link (nowhere to go yet).
- **Config:** `DEMO_TODAY` is documented in the README. Set it in `apps/web/.env.local` for local
  dev, and in Vercel for the demo deployment.

## Left to the builder

- Exact copy for descriptions and demo names, within the anti-goals.
- How the decorative shapes map to categories.
- Component internals and file split inside `components/home/`.

## Calls made without asking (check these)

- Ended events are hidden from "Also in the city". The festival card still shows when it has ended.
- The demo clock lives in the web app only. The future planner on the API may need its own copy.
- An invalid `DEMO_TODAY` stops the page with an error instead of being ignored.
- Trending is its own small collection for now. When restaurants exist as places, it can point to them.
