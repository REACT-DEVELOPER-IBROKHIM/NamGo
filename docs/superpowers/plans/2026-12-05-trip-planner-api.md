# Trip Planner API (PR 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the API side of the self-planning Trip Planner:

- the dish catalog
- a rule-based `POST /trips/arrange` that turns a visitor's picks into timed days
- ready-made trip templates
- anonymous share links

**Architecture:**

- A pure function `arrange(catalog, request, locale) → Trip` holds all the planning rules and is tested without a database.
- A loader builds its `Catalog` from MongoDB.
- Thin Hono routes validate input and wire the two together.
- Trips are stored and shared as a language-neutral `layout`. The server re-arranges a layout in "keep-order" mode to produce text in any language.

**Tech Stack:** Node 24 running TypeScript directly, Hono 4, the MongoDB 7 native driver, `node --test` against a real MongoDB, and Biome.

**Spec:** `docs/superpowers/specs/2026-12-05-trip-planner-design.md`

## Global Constraints

**Code**

- Use `.ts` import extensions and `import type`. No enums and no parameter properties, because Node strips types and does not compile them.
- API changes are additions only. Existing fields and endpoints keep working.
- Shared response types live in `packages/shared/src/index.ts` and never include `translations`. Stored docs use `Translatable<T, K>` from `apps/api/src/i18n.ts`.
- Use `badRequest(message)` from `apps/api/src/query.ts` for 400s.

**Tests**

- Tests use the real MongoDB, never mocks. Each test file uses its own database (`client.db("namgo_test_<name>")`), because files run in parallel.
- Write each test first and watch it fail.

**Data and secrets**

- Never commit connection strings or keys.
- Every commit message ends with a blank line and `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The first commit (Task 1) also adds `docs/superpowers/specs/2026-12-05-trip-planner-design.md` and this plan.
- Coordinates must come from a verified source (OSM or official), never typed from memory (Context.md §6).

**Time**

- Times are Asia/Tashkent wall-clock `HH:MM`, fixed UTC+5. Dates are `YYYY-MM-DD`. Work out the weekday from the date string, never from local `Date` methods.

**Planner values copied from the spec**

- `CITY_CENTRE = [71.648, 41.008]` (lng, lat).
- Budget bands per person per meal: economy `[0, 60_000]`, mid `[60_000, 150_000]`, premium `[150_000, Infinity]`.
- Hotel bands per night: economy `[0, 400_000]`, mid `[400_000, 900_000]`, premium `[900_000, Infinity]`.
- Pace (visits are sights and events; meals don't count):

  | Pace    | Day runs    | Visits a day |
  | ------- | ----------- | ------------ |
  | relaxed | 10:00–18:00 | up to 3      |
  | normal  | 09:30–20:00 | up to 4      |
  | busy    | 09:00–21:00 | up to 6      |

- Walking: up to 1.2 km at 4 km/h. With `withElders` or a relaxed pace, the limit drops to 0.6 km. Beyond that it's a taxi at 25 km/h plus 5 minutes.
- Fixed blocks:
  - lunch 12:30 for 60 minutes
  - dinner 18:30 for 75 minutes
  - breakfast 08:30 for 45 minutes, only when a hotel is set
  - rest 14:00 for 90 minutes, on relaxed pace or with `withElders`
- Defaults when data is missing: a sight visit lasts 60 minutes; an event lasts 120 minutes.
- Request limits: up to 7 days, 10 people and 40 picks, and a 32 KB body.
- Share links: the id is 12 base62 characters, and links expire 365 days after `createdAt`.

## Review Focus

1. **A local database with no restaurants.** Hotels and restaurants live only in Atlas, so a dish pick finds no restaurant. Expected: the plan still comes back, the dish is in `unplaced` as `not_available`, and meal slots have no suggestion. No 500 error. Test in Task 5.
2. **A layout saved on the phone that names deleted places.** Expected: those stops are dropped into `unplaced` as `not_available`, and the rest of the plan is kept. Test in Task 6.
3. **The same pick sent twice.** Expected: it is placed once. Test in Task 4.
4. **A place with no location**, such as an event or a sight missing coordinates. Expected: it is placed with `location: null` and no travel time to or from it, and nothing crashes. Test in Task 4.
5. **Invalid or abusive request bodies:** wrong types, unknown values, 41 picks, a body over 32 KB, or a body that isn't JSON. Expected: a 400 or 413 with an `{error}` message, never a 500. Test in Task 8.

---

## File map

| File                                                                  | Responsibility                                                          |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `packages/shared/src/index.ts` (modify)                               | `Dish`, `DishDetail`, `Sight`, optional event fields, all `Trip*` types |
| `apps/api/src/opening-hours.ts` (modify)                              | export `WEEKDAYS`, `toMinutes`; add `weekdayOf`, `isOpenDuring`         |
| `apps/api/src/i18n.ts` (modify)                                       | `DishDoc`, `SightDoc`, `TemplateDoc`                                    |
| `apps/api/src/dishes.ts` (create)                                     | `GET /dishes`, `GET /dishes/:slug`                                      |
| `apps/api/src/planner/constants.ts` (create)                          | the numbers above                                                       |
| `apps/api/src/planner/geo.ts` (create)                                | `distanceKm`, `travel`                                                  |
| `apps/api/src/planner/copy.ts` (create)                               | reason strings in en, uz and ru                                         |
| `apps/api/src/planner/catalog.ts` (create)                            | `Catalog` type, `loadCatalog`                                           |
| `apps/api/src/planner/arrange.ts` (create)                            | `arrange` (auto and keep-order)                                         |
| `apps/api/src/planner/validate.ts` (create)                           | `parseArrangeRequest`, `parseSharedTripRequest`                         |
| `apps/api/src/trips.ts` (create)                                      | `/trips/arrange`, `/trips/templates`, `/trips/shared`                   |
| `apps/api/src/indexes.ts` (create)                                    | `ensureIndexes`                                                         |
| `apps/api/src/app.ts` (modify)                                        | mount `/dishes` and `/trips`                                            |
| `apps/api/src/seed.ts`, `apps/api/src/seed-trips.ts` (modify, create) | dishes, templates, event times; remove the duplicate `shashlik`         |
| `apps/api/test/fixtures/trip.ts` (create)                             | catalog builders for the planner tests                                  |
| `apps/api/test/{opening-hours,dishes,arrange,trips}.test.ts`          | tests                                                                   |
| `README.md` (modify)                                                  | Trips API docs, `ensureIndexes` on Atlas                                |

---

### Task 1: Opening-hours helpers for planning a visit

**Files:**

- Modify: `apps/api/src/opening-hours.ts`
- Test: `apps/api/test/opening-hours.test.ts`

**Interfaces:**

- Produces:
  - `export const WEEKDAYS: Weekday[]` (indexed by `getUTCDay()`)
  - `export function toMinutes(time: string): number`
  - `export function fromMinutes(minutes: number): string` (returns `"HH:MM"`)
  - `export function weekdayOf(date: string): Weekday`
  - `export function isOpenDuring(hours: OpeningHours | null, date: string, start: number, minutes: number): boolean | null`, where `start` is in minutes since midnight and `null` means the hours are unknown

- [ ] **Step 1: Write the failing tests**, appended to `opening-hours.test.ts`, reusing its `week()` helper:
  - `weekdayOf("2026-12-07") === "mon"` and `weekdayOf("2026-12-13") === "sun"`.
  - `fromMinutes(570) === "09:30"`, `fromMinutes(1440) === "24:00"`, and `toMinutes("18:30") === 1110`.
  - With `week({open:"09:00", close:"18:00"})`:
    - `isOpenDuring(h, "2026-12-07", toMinutes("09:00"), 60) === true`
    - `isOpenDuring(h, "2026-12-07", toMinutes("17:30"), 60) === false` (it would close mid-visit)
    - `isOpenDuring(h, "2026-12-07", toMinutes("08:30"), 60) === false`
  - With `week(..., { mon: null })`: `isOpenDuring(h, "2026-12-07", 600, 60) === false`.
  - With hours that run past midnight, `week({open:"18:00", close:"02:00"})`: `isOpenDuring(h, "2026-12-07", toMinutes("23:30"), 60) === true` (the visit runs to 00:30).
  - `isOpenDuring(null, "2026-12-07", 600, 60) === null`.
- [ ] **Step 2: Run the tests to see them fail.** Run `npm test -w @namgo/api -- --test-name-pattern="isOpenDuring|weekdayOf|fromMinutes"`. Expected: FAIL, because the exports are missing.
- [ ] **Step 3: Implement them.**
  - Export the existing `WEEKDAYS` and `toMinutes`.
  - `weekdayOf` uses `new Date(`${date}T00:00:00Z`).getUTCDay()`.
  - `isOpenDuring` checks the visit's start and end moments with `isOpenAt` and requires both to be open. The end moment is `start + minutes - 1`, so a visit ending exactly at closing time counts as open. To build those moments, turn the date and minutes into a `Date` with `Date.UTC(y, m-1, d, 0, minutes) - 5h`. `isOpenAt` already handles hours that run past midnight.
- [ ] **Step 4: Run the tests.** Run `npm test -w @namgo/api`. Expected: PASS, including the existing `isOpenAt` tests.
- [ ] **Step 5: Commit.** `git commit -m "Add opening-hours helpers for planning a visit"`

---

### Task 2: Shared types and the dishes endpoint

**Files:**

- Modify: `packages/shared/src/index.ts`, `apps/api/src/i18n.ts`, `apps/api/src/app.ts`
- Create: `apps/api/src/dishes.ts`
- Test: `apps/api/test/dishes.test.ts`

**Interfaces:**

- Produces these types, exactly as below. Every later task uses them.

```ts
export type Meal = "breakfast" | "lunch" | "dinner";
export type Money = { currency: "UZS"; min: number; max: number };

export type Dish = {
  slug: string; // same slug as the trending item, e.g. "wedding-plov"
  name: string;
  description: string;
  meal: Meal[];
  vegetarian: boolean;
  /** One portion; null when no source gives one */
  price: Money | null;
  /** Restaurant slugs where the dish is known to be served */
  served_at: string[];
  /** Fallback: any restaurant whose cuisines include one of these (case-insensitive) */
  served_by_cuisine: string[];
  source: DataSource;
};
export type DishDetail = Dish & { restaurants: RestaurantSummary[] };

export type SightCategory =
  | "park"
  | "mosque"
  | "madrasah"
  | "museum"
  | "bazaar"
  | "monument"
  | "nature"
  | "other";
export type SightTag = "kids" | "elders" | "little_walking" | "photos";
/** Built by the sightseeing places API; the planner reads only these fields */
export type Sight = {
  slug: string;
  name: string;
  description: string;
  category: SightCategory;
  location: { type: "Point"; coordinates: [number, number] } | null;
  opening_hours: OpeningHours | null;
  visit_minutes: number | null;
  /** min 0 and max 0 means free */
  price: Money | null;
  good_for: SightTag[];
  images: { url: string; source: string }[];
  source: DataSource;
};

// CityEvent gains (all optional):
//   location?: { type: "Point"; coordinates: [number, number] } | null;
//   /** HH:MM; without it the event is a flexible visit */
//   startTime?: string;
//   minutes?: number;

export type TripPickKind = "sight" | "event" | "dish" | "restaurant" | "hotel";
export type TripPick = { kind: TripPickKind; slug: string };
export type TripPace = "relaxed" | "normal" | "busy";
export type TripBudget = "economy" | "mid" | "premium";
export type TripInterest = "food" | "history" | "festival" | "nature" | "shopping" | "photos";
export type TripPrefs = {
  startDate: string; // YYYY-MM-DD
  days: number; // 1–7
  people: number; // 1–10
  withKids: boolean;
  withElders: boolean;
  pace: TripPace;
  budget: TripBudget;
  vegetarian: boolean;
  interests: TripInterest[];
};

/** The trip without any text: what the phone and share links store */
export type LayoutStop =
  | { kind: "sight" | "event"; slug: string }
  | {
      kind: "meal";
      meal: Meal;
      at: "restaurant" | "hotel";
      slug: string;
      dish?: string;
      suggested?: boolean;
    }
  | { kind: "rest" };
export type TripLayout = LayoutStop[][]; // one array per day

export type TripWarning = "closed" | "hours_unknown";
export type TripStop = {
  kind: "sight" | "event" | "meal" | "rest";
  slug: string | null; // null for rest
  meal: Meal | null;
  at: "restaurant" | "hotel" | null;
  dish: { slug: string; name: string } | null;
  title: string;
  start: string; // HH:MM
  minutes: number;
  location: [number, number] | null; // [lng, lat]
  phone: string | null;
  reason: string;
  /** For the whole party */
  cost: { min: number; max: number } | null;
  suggested: boolean;
  /** Other restaurant slugs for Swap; only on suggested meals */
  alternatives: string[];
  travelNext: { minutes: number; mode: "walk" | "taxi" } | null;
  warnings: TripWarning[];
};
export type TripDay = { date: string; stops: TripStop[] };
export type UnplacedReason = "closed" | "no_room" | "not_available" | "not_on_dates";
export type Trip = {
  version: 1;
  plannedBy: "auto" | "ai";
  notice?: "ai_unavailable";
  days: TripDay[];
  layout: TripLayout;
  hotel: { slug: string; name: string } | null;
  unplaced: { pick: TripPick; reason: UnplacedReason }[];
  cost: { currency: "UZS"; min: number; max: number; unknownFees: boolean };
};
export type ArrangeRequest = { prefs: TripPrefs; picks: TripPick[]; layout?: TripLayout };

export type TripTemplate = {
  slug: string;
  title: string;
  description: string;
  rank: number;
  /** Show only when the trip dates overlap a festival */
  festival: boolean;
  picks: TripPick[];
  prefs: Partial<Pick<TripPrefs, "days" | "pace" | "withKids" | "withElders" | "interests">>;
};
export type SharedTripRequest = { prefs: TripPrefs; layout: TripLayout; hotel?: string };
export type SharedTrip = { id: string; prefs: TripPrefs; trip: Trip };
```

- In `i18n.ts`, add `DishDoc = Translatable<Dish, "name" | "description">`, `SightDoc = Translatable<Sight, "name" | "description">` and `TemplateDoc = Translatable<TripTemplate, "title" | "description">`.
- `dishes.ts` exports `dishRoutes(db: Db): Hono`.

- [ ] **Step 1: Write the failing test.** In `dishes.test.ts`, use database `namgo_test_dishes`. `beforeEach` clears `dishes` and `restaurants`, then inserts:
  - Two dishes:
    - `plov`: `served_at: ["beta"]`, `served_by_cuisine: ["Uzbek"]`, with `translations.ru.name = "Плов"`.
    - `somsa`: `served_at: []`, `served_by_cuisine: ["Uzbek"]`.
  - Three restaurants (copy the full `Restaurant` fixture shape from `restaurants.test.ts`):
    - `alpha`: cuisines `["Turkish"]`, rating 4.9.
    - `beta`: cuisines `["Uzbek"]`, rating 4.1.
    - `gamma`: cuisines `["uzbek"]`, rating 4.6.

  Tests:
  - `GET /dishes?lang=ru` returns 2 items sorted by name in that language. The `plov` item's name is `"Плов"` and it has no `translations` key.
  - `GET /dishes/plov` lists restaurant slugs `["beta", "gamma"]`: the `served_at` one first, then cuisine matches by rating descending, at most 5. Items have no `alt_names`, `links` or `category`, the same summary shape as the restaurant list.
  - `GET /dishes/somsa` lists `["gamma", "beta"]` (a case-insensitive cuisine match, by rating).
  - `GET /dishes/nope` returns 404 with `{error}`.
- [ ] **Step 2: Run the test to see it fail.** Run `npm test -w @namgo/api -- test/dishes.test.ts`. Expected: FAIL with a 404 on `/dishes`.
- [ ] **Step 3: Add the shared types, the doc aliases and `dishRoutes`, and mount it** in `createApp` with `app.route("/dishes", dishRoutes(db))`. Localize docs with `localize`/`parseLocale` and sort with `localeCompare(…, locale)`, the same as `/places`. For the restaurant lookup, use the restaurant list's summary projection (`{_id:0, alt_names:0, links:0, category:0}`): the `served_at` slugs come first in their own order, then cuisine matches via case-insensitive anchored regexes (`escapeRegex`) sorted by `rating.average` descending, then `slug`, with no duplicates and a limit of 5.
- [ ] **Step 4: Run the tests.** Run `npm test -w @namgo/api && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add the dishes API and trip planner types"`

---

### Task 3: Dish and event data

**Files:**

- Create: `apps/api/src/seed-trips.ts`, which exports `dishes: DishDoc[]` and `eventTimes: Record<string, Pick<CityEvent, "location" | "startTime" | "minutes">>`
- Modify: `apps/api/src/seed.ts`

**Interfaces:**

- Consumes: `DishDoc` from Task 2.
- Produces: the seeded `dishes` collection. Its slugs include the trending slugs `wedding-plov`, `tandir-somsa`, `kazan-kabob` and `shashlik`.

- [ ] **Step 1: Research the dishes.** Find 12 dishes typical of Namangan and the Fergana Valley from public sources: uzbekistan.travel, Wikipedia, Wikivoyage, and local news. Start from wedding plov, tandir somsa, kazan kabob, shashlik, lagman, manti, chuchvara, norin, mastava, Namangan non, chalop and sumalak (spring only, so lunch only). For each dish, record:
  - names in en, uz (Latin, with `ʻ`) and ru, and a one-sentence description in each language
  - `meal`: each dish must include `lunch` or `dinner`
  - `vegetarian`
  - `served_by_cuisine: ["Uzbek"]`, plus `"Tea house"` or similar only when that value is seen in the restaurant data
  - `served_at: []`, unless a source names a restaurant that exists in the Atlas data
  - `price`: copy the range from `seed-guide.ts` `prices` when it has the dish (plov, somsa); otherwise `null`
  - `source`: `"verified"` when the dish facts come from a source, otherwise `"demo"`

  Put each dish's source URL in a comment above it.
- [ ] **Step 2: Research the festival's location.** Look up Babur Park's coordinates on OpenStreetMap (Nominatim, `Babur Park Namangan`). Use them for `flower-festival-2026` with no `startTime`, so it's a flexible visit, and `minutes: 120`. If no verified point is found, use `location: null`. Demo evening events get `startTime: "19:00"` and `minutes: 90`, using the same Babur Park location when it's verified.
- [ ] **Step 3: Seed it.**
  - In `seed.ts`, run `await insertMissing("dishes", dishes)`.
  - Add each `eventTimes` entry with `updateOne({slug}, [{ $set: { field: { $ifNull: ["$field", value] } } }])`, so edited data is never overwritten. This is the same `$ifNull` approach as `insertMissing`.
  - Remove the duplicated `shashlik` trending entry.
- [ ] **Step 4: Check it.** Run `npm run db && npm run seed`, then `curl -s localhost:4000/dishes?lang=uz | head -c 400` with `npm run dev -w @namgo/api` running. Expected: 12 dishes with Uzbek names. Then run `npm run typecheck`.
- [ ] **Step 5: Commit.** `git commit -m "Seed Namangan dishes and festival venue times"`

---

### Task 4: The arrange engine, part 1 (constants, travel, visits on a timeline)

**Files:**

- Create: `apps/api/src/planner/constants.ts`, `apps/api/src/planner/geo.ts`, `apps/api/src/planner/copy.ts`, `apps/api/src/planner/catalog.ts` (types only in this task), `apps/api/src/planner/arrange.ts`
- Create: `apps/api/test/fixtures/trip.ts`
- Test: `apps/api/test/arrange.test.ts`

**Interfaces:**

- Consumes: Task 1's helpers and Task 2's types.
- Produces:
  - `constants.ts`: `CITY_CENTRE`, `MEAL_BANDS: Record<TripBudget, [number, number]>`, `HOTEL_BANDS`, `PACES: Record<TripPace, {start: number; end: number; visits: number}>` (in minutes), `BLOCKS` (`lunch`, `dinner`, `breakfast` and `rest`, each `{start, minutes}`), `DEFAULT_VISIT_MINUTES = 60`, `DEFAULT_EVENT_MINUTES = 120`, `LIMITS = {days: 7, people: 10, picks: 40, bodyBytes: 32 * 1024}`.
  - `geo.ts`: `distanceKm(a: [number, number], b: [number, number]): number` (haversine, R = 6371) and `travel(km: number, prefs: TripPrefs): {minutes: number; mode: "walk" | "taxi"}`. Walk minutes are `Math.ceil(km / 4 * 60)`; taxi minutes are `Math.round(km / 25 * 60) + 5`.
  - `catalog.ts`:

    ```ts
    export type Catalog = {
      sights: Map<string, Sight>;
      events: Map<string, CityEvent>;
      dishes: Map<string, Dish>;
      /** Every restaurant with a precise location, plus any picked or serving one */
      restaurants: RestaurantSummary[];
      hotel: Hotel | null;
    };
    ```

    Catalog contents are already localized.
  - `copy.ts`: `reasons(locale: Locale): { picked: string; festival: string; serves: (dish: string) => string; suggested: (rating: number | null) => string; breakfast: string; rest: string; restTitle: string; breakfastTitle: string }`, in en, uz and ru.
  - `arrange.ts`: `export function arrange(catalog: Catalog, request: ArrangeRequest, locale: Locale): Trip`.
  - `test/fixtures/trip.ts`:
    - `prefs(overrides?: Partial<TripPrefs>): TripPrefs`, defaulting to `{startDate: "2026-12-07" /* Mon */, days: 1, people: 2, withKids: false, withElders: false, pace: "normal", budget: "mid", vegetarian: false, interests: []}`
    - `sight(slug, overrides?)`: a sight at `CITY_CENTRE` open 09:00–18:00 every day, `visit_minutes: 60`, `price {0, 0}`
    - `event(slug, overrides?)`
    - `restaurant(slug, overrides?)`: the full `RestaurantSummary` shape
    - `dish(slug, overrides?)`
    - `catalog(parts: Partial<{sights, events, dishes, restaurants, hotel}>)`, which accepts arrays and builds the Maps

**The algorithm for auto mode (no `layout`).** These are decisions the signature doesn't make.

1. **Picks.** Deduplicate by `kind:slug` and keep the first. The `hotel` pick only sets the base. Look each pick up in the catalog; a missing one goes to `unplaced` as `not_available`.
2. **Days.** `dates[i] = startDate + i`. The base point is the hotel's coordinates or `CITY_CENTRE`.
3. **Fixed blocks for each day**, in time order:
   - breakfast (only with a hotel)
   - lunch and dinner meal slots, filled in Task 5; in this task they are placeholders that sights schedule around
   - rest (relaxed pace or `withElders`)
   - events that have a `startTime` and run on that date, each placed only once per trip, on the first trip day it runs. An event that runs on no trip date goes to `unplaced` as `not_on_dates`.
4. **Flexible visits.** These are sights, plus events with no `startTime`, which go on the first trip day they run.
   - Sort by bearing from the base, `atan2(dLat, dLng)`, with ties broken by slug.
   - Split the sorted list into `days` consecutive chunks as evenly as possible, never exceeding each day's remaining cap (`PACES[pace].visits` minus the fixed events that day). Whatever doesn't fit goes to `unplaced` as `no_room`, last in the sorted list first.
   - Order each day's chunk by nearest neighbour from the base. Visits with no location go last.
5. **Timeline for each day.** Keep a cursor, starting at `PACES[pace].start`. For each visit in order:
   - Try these start times in turn:
     1. the cursor plus travel from the previous located stop (the first visit of a day has no travel)
     2. the visit's opening time that day, if later
     3. the end of each fixed block after the cursor
   - Take the first start where all three hold:
     - `isOpenDuring` is not `false`
     - it doesn't overlap a fixed block
     - it ends by `PACES[pace].end`
   - If none works, move the visit to the end of the next day that has room, and run that day again; then try the day after. If it fits nowhere, it goes to `unplaced` as `closed` when its hours rule out every day, otherwise `no_room`.
   - Unknown hours (`null`) count as open and add the `hours_unknown` warning.
6. **Travel.** Afterwards, set `travelNext` for each stop that has a location and is followed by a located stop on the same day. Use `travel(distanceKm(...), prefs)`, where the walk limit is 0.6 km with `withElders` or on relaxed pace, and 1.2 km otherwise.
7. **Layout.** `Trip.layout` mirrors `days`.

- [ ] **Step 1: Write the failing tests** in `arrange.test.ts`. They're pure, with no database.
  - **`travel`:** 0.98965 km with normal prefs gives `{mode: "walk", minutes: 15}`. The same distance with `withElders: true` gives `{mode: "taxi", minutes: 7}`. `distanceKm(CITY_CENTRE, [71.648, 41.0169])` is about 0.98965 km (±0.001).
  - **Visits in a day:** one day, sights `a` and `b`, with `b` 0.0089° north. The result has two `sight` stops: `a` at `"09:30"` and `b` at `"10:45"`. That's 60 minutes of visiting plus a 15-minute walk. `a.travelNext` is `{walk, 15}`.
  - **Relaxed pace cap:** relaxed, 1 day, 5 sights. 3 are placed; 2 go to `unplaced` with `no_room`. With `withElders` also set, a rest stop sits at `"14:00"` for 90 minutes.
  - **Closed day:** 2 days; sight `m` is closed on Monday. `m` is on day 2 (`"2026-12-08"`). With 1 day, `m` goes to `unplaced` with reason `closed`.
  - **Closing time:** a sight open 09:00–10:00 with a 90-minute visit goes to `unplaced`.
  - **Visits avoid lunch:** 4 sights, normal pace. No visit overlaps 12:30–13:30.
  - **Fixed event:** an event with `startTime "19:00"` running across all trip dates appears once in a 3-day trip, on day 1 at `"19:00"`. An event with `endDate` before `startDate` goes to `unplaced` with `not_on_dates`.
  - **Festival with no `startTime`:** it's placed as a flexible visit, once, with `reason === reasons("en").festival`.
  - **Duplicate picks** (Review Focus 3): `[{sight a}, {sight a}]` gives a single stop.
  - **No location** (Review Focus 4): an event with `location: null` has `location: null`, and the stop before it has `travelNext: null`.
  - **Deterministic:** the same input twice gives `assert.deepEqual` results.
  - **Language:** reasons differ between `en` and `ru`.
- [ ] **Step 2: Run the tests to see them fail.** Run `npm test -w @namgo/api -- test/arrange.test.ts`. Expected: FAIL, because the module is missing.
- [ ] **Step 3: Implement** `constants.ts`, `geo.ts`, `copy.ts`, the `Catalog` type and `arrange` steps 1–7. Lunch and dinner stay as fixed blocks with no stop output yet; Task 5 fills them.
- [ ] **Step 4: Run the tests.** Run `npm test -w @namgo/api && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Arrange picked sights and events into timed days"`

---

### Task 5: The arrange engine, part 2 (meals, dishes, suggestions, cost)

**Files:**

- Modify: `apps/api/src/planner/arrange.ts`
- Test: `apps/api/test/arrange.test.ts`

**Interfaces:**

- Consumes: Task 4.
- Produces: meal stops, the `cost` of each stop and of the trip, `Trip.hotel`, and `Trip.cost`.

**Rules**

- **Meal slots.** Each day has `lunch` and `dinner`, plus `breakfast` only when a hotel is set. Breakfast is `at: "hotel"`, with `slug` the hotel slug, `title = reasons.breakfastTitle`, and `cost: null`.
- **Places that serve a dish.** These are `served_at` restaurants that are in the catalog, then catalog restaurants whose `cuisines` case-insensitively include one of `served_by_cuisine`.
- **Picked dishes, in pick order.** Each goes into the first free lunch or dinner slot whose meal is in `dish.meal`. Its restaurant is the nearest serving place that's open for the whole block (`isOpenDuring`), measured from the stop before the slot, or the base. Hours that are `null` count as open, with the `hours_unknown` warning.
  - If nothing serves the dish, it goes to `unplaced` as `not_available`.
  - If no slot is free, it goes to `unplaced` as `no_room`.
  - The stop gets `dish: {slug, name}` and `reason: serves(dish.name)`.
- **Picked restaurants.** Each goes into the first free lunch or dinner slot it's open for, with `reason: picked`. Otherwise it goes to `unplaced` as `closed` or `no_room`.
- **Empty slots get suggestions.** Candidates must:
  - have a non-null `price.max`
  - have a price range `[price.min ?? 0, price.max]` that overlaps `MEAL_BANDS[budget]` without only touching it at an edge
  - be open for the whole block
  - not already be used in the trip

  Rank them by distance bucket from the previous stop (≤ 1.5 km first), then `rating.average` descending (nulls last), then `slug`. The first becomes the stop, with `suggested: true` and `reason: suggested(rating)`. The next 3 slugs go in `alternatives`. With no candidates, the slot is left out; it is not an error.
- **Cost.**
  - A sight costs `price × people`.
  - A meal costs the restaurant's `[min ?? max, max] × people`.
  - Events, rest and breakfast at the hotel cost `null`.
  - The hotel costs `[price.min ?? price.max, price.max] × (days − 1) × ceil(people / 2)` when its price is known.
  - `unknownFees` is true when any placed sight or meal, or the hotel, has an unknown price.

- [ ] **Step 1: Write the failing tests.**
  - **Dish to restaurant:** dish `plov` (lunch, `served_by_cuisine ["Uzbek"]`). Restaurants:
    - `near`: Uzbek, at the base, open all day, price 40k–55k
    - `far`: Uzbek, 0.05° away
    - `turk`: Turkish, at the base

    The lunch stop is `slug "near"`, `dish.slug "plov"`, `start "12:30"`, `suggested false`.
  - **Dish with no restaurant** (Review Focus 1): `catalog({restaurants: []})` with a dish pick returns a plan. The dish is in `unplaced` as `not_available`, and there are no meal stops.
  - **Suggestions within budget:** budget `economy` with restaurants priced 30k–50k (`cheap`) and 200k–250k (`posh`). The lunch suggestion is `cheap` with `suggested: true`, and its `alternatives` don't include `posh`. With budget `premium`, the suggestion is `posh`.
  - **Closed for dinner:** a restaurant open 09:00–17:00 is never the dinner stop.
  - **Not reused:** in a 2-day trip with 4 or more candidates, no restaurant slug appears twice.
  - **Breakfast:** breakfast at the hotel only when a `hotel` pick is set, at `"08:30"`, with `cost null`.
  - **Cost:** people 2, one sight priced `{10_000, 10_000}`, lunch at a restaurant priced 40k–55k, dinner left without candidates. `Trip.cost` is `{min: 100_000, max: 130_000, unknownFees: false}`, from 2 × 10k + 2 × 40k and 2 × 10k + 2 × 55k. With a sight whose `price` is `null`, `unknownFees` is `true`.
  - **Hotel cost:** a 3-day trip for 3 people, hotel priced 300k–500k. The hotel part is `300k×2×2 … 500k×2×2`.
- [ ] **Step 2: Run the tests to see them fail.** Run `npm test -w @namgo/api -- test/arrange.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement the meal, suggestion and cost rules** in `arrange.ts`. Keep helpers private and the file focused; if it grows past about 300 lines, move the meal logic to `planner/meals.ts`.
- [ ] **Step 4: Run the tests.** Run `npm test -w @namgo/api && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Place dishes and suggested meals within the budget"`

---

### Task 6: Keep-order mode

**Files:**

- Modify: `apps/api/src/planner/arrange.ts`
- Test: `apps/api/test/arrange.test.ts`

**Interfaces:**

- Produces: when `request.layout` is present, `arrange` uses the visitor's order and ignores every pick except `hotel`.

**Rules**

- The layout is truncated or padded with empty days to `prefs.days`. Each day runs its stops in order, with the cursor starting at the pace start.
- **Start times:**
  - a sight starts at the cursor plus travel
  - an event starts at `max(cursor + travel, startTime)`
  - a meal starts at `max(cursor + travel, BLOCKS[meal].start)`
  - a rest starts at `max(cursor, BLOCKS.rest.start)`
- **Nothing is moved.** A stop that `isOpenDuring` rules out stays where it is and gets the `closed` warning.
- **Missing slugs** (a sight, event or restaurant not in the catalog) are dropped into `unplaced` as `not_available`. Meal picks use kind `restaurant`.
- **Suggested meals** keep `suggested: true` and get freshly computed `alternatives`.

- [ ] **Step 1: Write the failing tests.**
  - **Order is kept:** auto mode gives the order `a`, `b`. Calling again with `layout: [[{sight b}, {sight a}]]` gives `b` at `"09:30"`, then `a`.
  - **No moving:** a closed-on-Monday sight in a layout for Monday stays on day 1 with `warnings: ["closed"]`.
  - **Lunch:** a layout `[[{meal lunch at restaurant near}], …]` with the cursor at 10:30 starts lunch at `"12:30"`.
  - **Old layout** (Review Focus 2): a layout naming `gone` (not in the catalog) returns `unplaced: [{pick: {kind: "sight", slug: "gone"}, reason: "not_available"}]` and keeps the other stops.
  - **Language:** the same layout arranged with `ru` has the same `layout` and different `reason` text.
  - **Round trip:** `arrange(c, {…, layout: auto.layout}).layout` deep-equals `auto.layout`.
- [ ] **Step 2: Run the tests to see them fail.** Expected: FAIL.
- [ ] **Step 3: Implement keep-order mode.**
- [ ] **Step 4: Run the tests.** Run `npm test -w @namgo/api && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Re-arrange a saved trip in the visitor's order"`

---

### Task 7: Loading the catalog from MongoDB

**Files:**

- Modify: `apps/api/src/planner/catalog.ts`
- Test: `apps/api/test/trips.test.ts` (create; database `namgo_test_trips`)

**Interfaces:**

- Produces: `export async function loadCatalog(db: Db, request: ArrangeRequest, locale: Locale): Promise<Catalog>`.

**Rules**

- **Sights:** from collection `sights`, the picked and layout slugs only, localized with `SightDoc`. A missing collection returns nothing, not an error.
- **Events:** all events, localized.
- **Dishes:** the picked and layout dish slugs, localized.
- **Restaurants:** every doc with `location_precise: true`, plus any doc whose slug is picked, in the layout, or in a picked dish's `served_at`, using the summary projection.
- **Hotel:** the `hotel` pick's slug.

- [ ] **Step 1: Write the failing test.** Seed one sight (as a `SightDoc` with `ru` translations), one event, one dish, and restaurants `p` (precise) and `q` (`location_precise: false`, but in the dish's `served_at`). Then:
  - `loadCatalog(db, {prefs, picks: [{sight s}, {dish d}]}, "ru")` returns the sight's Russian name.
  - `restaurants` has the slugs `p` and `q`, and no other.
  - With `sights` dropped, the result has an empty `sights` map.
- [ ] **Step 2: Run it to see it fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run it to see it pass.**
- [ ] **Step 5: Commit.** `git commit -m "Load the trip planner catalog"`

---

### Task 8: `POST /trips/arrange` with validation

**Files:**

- Create: `apps/api/src/planner/validate.ts`, `apps/api/src/trips.ts`
- Modify: `apps/api/src/app.ts`
- Test: `apps/api/test/trips.test.ts`

**Interfaces:**

- Produces:
  - `parseArrangeRequest(body: unknown): ArrangeRequest` and `parseSharedTripRequest(body: unknown): SharedTripRequest`. Both throw `badRequest` with a message naming the bad field.
  - `tripRoutes(db: Db, now: () => Date): Hono`, mounted in `createApp` with `app.route("/trips", tripRoutes(db, now))`. `createApp`'s signature does not change.

**Validation rules**

- **Dates and counts:**
  - `startDate` is a real calendar date within 400 days of `now()` in either direction. The web app enforces "today onwards" with its own clock that follows `DEMO_TODAY`, so the API only blocks nonsense.
  - `days` is a whole number from 1 to 7, and `people` from 1 to 10.
- **Flags and choices:**
  - Booleans must be booleans.
  - `pace`, `budget` and `interests` must use the known values, with `interests` free of repeats.
- **Picks:**
  - `picks` is an array of at most 40.
  - Each pick has a `kind` from `TripPickKind` and a `slug` matching `/^[a-z0-9-]{1,80}$/`.
- **Layout:**
  - Up to 7 days, each with up to 12 stops.
  - Every stop matches one `LayoutStop` variant, with slugs checked the same way.
  - Only `meal` stops may carry `dish` and `suggested`.
- **Request body:**
  - Use Hono `bodyLimit({maxSize: LIMITS.bodyBytes, onError})` for a 413 `{error}`.
  - JSON that won't parse gives 400 `{error: "body must be JSON"}`.
- **Response:** the handler runs `arrange(await loadCatalog(db, req, locale), req, locale)` and returns the `Trip`.

- [ ] **Step 1: Write the failing tests** in `trips.test.ts`.
  - **Happy path:** `POST /trips/arrange?lang=uz` with a dish pick (seeded) and a seeded Uzbek restaurant returns 200 with `days.length === prefs.days` and the dish placed at lunch.
  - **Bad requests** (Review Focus 5) return 400 with an `error` string naming the field:
    - `days: 8`
    - `people: 0`
    - `pace: "fast"`
    - `startDate: "2026-02-30"`
    - `startDate` 2 years ahead
    - 41 picks
    - a pick `{kind: "hotel", slug: "../x"}`
    - a layout stop `{kind: "meal", meal: "brunch"}`
    - a body that is `"[]"`
    - a body that is `"not json"`
  - **Too big:** a 40 KB body returns 413.
  - **Unknown fields** are ignored: the request still succeeds.
- [ ] **Step 2: Run them to see them fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run the tests.** Run `npm test -w @namgo/api && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add POST /trips/arrange"`

---

### Task 9: Ready-made trips

**Files:**

- Modify: `apps/api/src/trips.ts`, `apps/api/src/seed-trips.ts`, `apps/api/src/seed.ts`
- Test: `apps/api/test/trips.test.ts`

**Interfaces:**

- Produces: `GET /trips/templates?lang=`, which returns `TripTemplate[]` sorted by `rank`, localized, with no `_id` or `translations`.

- [ ] **Step 1: Write the failing test.** Seed two `TemplateDoc`s with ranks 2 and 1 and a `uz` title. `GET /trips/templates?lang=uz` returns them in rank order with the Uzbek title.
- [ ] **Step 2: Run it to see it fail.**
- [ ] **Step 3: Implement the route.** In `seed-trips.ts`, write the 4 `templates: TemplateDoc[]` in en, uz and ru:

  | Slug                | Rank | Picks                                                            | Prefs                               | `festival` |
  | ------------------- | ---- | ---------------------------------------------------------------- | ----------------------------------- | ---------- |
  | `taste-of-namangan` | 1    | dishes `wedding-plov`, `tandir-somsa`, `kazan-kabob`, `shashlik` | `days 2`, `interests ["food"]`      | false      |
  | `family-with-kids`  | 2    | dish `wedding-plov`                                              | `withKids true`, `pace "relaxed"`   | false      |
  | `easy-pace`         | 3    | dish `tandir-somsa`                                              | `pace "relaxed"`, `withElders true` | false      |
  | `festival-day`      | 4    | event `flower-festival-2026`                                     | `days 1`, `interests ["festival"]`  | true       |

  Leave a comment that sight picks are added once the sights API lands. `insertMissing` only fills missing fields, so updating `picks` later needs a direct `$set`.

  Seed with `insertMissing("trip_templates", templates)`.
- [ ] **Step 4: Run the tests** and `npm run seed`. Expected: PASS, and the seed succeeds.
- [ ] **Step 5: Commit.** `git commit -m "Add ready-made trip templates"`

---

### Task 10: Share links and indexes

**Files:**

- Create: `apps/api/src/indexes.ts`
- Modify: `apps/api/src/trips.ts`, `apps/api/src/seed.ts`, `README.md`
- Test: `apps/api/test/trips.test.ts`

**Interfaces:**

- Produces:
  - `ensureIndexes(db: Db): Promise<void>`. It creates:
    - `shared_trips`: `{id: 1}` unique, and `{createdAt: 1}` with `expireAfterSeconds: 365 * 24 * 3600`
    - `dishes` and `trip_templates`: `{slug: 1}` unique
  - `POST /trips/shared` takes a `SharedTripRequest` and returns 201 `{id}`.
  - `GET /trips/shared/:id?lang=` returns a `SharedTrip`.
  - The stored doc is `{id, prefs, layout, hotel?, createdAt: Date}`. No other request field is stored.

- [ ] **Step 1: Write the failing tests.**
  - **Round trip:** `POST` then `GET …?lang=ru` returns the same `prefs`, and `trip.layout` deep-equals the posted layout. The text is in Russian (assert a seeded dish's `ru` name appears).
  - **Id format:** the id matches `/^[0-9A-Za-z]{12}$/`, and two posts give different ids.
  - **Only known fields stored:** posting an extra field `note: "secret"` means the stored doc (read directly from the collection) has no `note`.
  - **Unknown id:** `GET /trips/shared/AAAAAAAAAAAA` returns 404 `{error}`. An id in the wrong format returns 404 too, without a database lookup.
  - **Indexes:** after `ensureIndexes(db)`, `db.collection("shared_trips").indexes()` includes `createdAt_1` with `expireAfterSeconds 31536000` and a unique `id_1`. Running `ensureIndexes` twice doesn't throw.
- [ ] **Step 2: Run them to see them fail.**
- [ ] **Step 3: Implement it.**
  - The id comes from `randomBytes(12)`, mapping each byte `b` to `ALPHABET[b % 62]`. The slight bias is acceptable for an unguessable link.
  - On a duplicate key error (11000), retry once.
  - `GET` re-arranges with `{prefs, picks: hotel ? [{kind: "hotel", slug: hotel}] : [], layout}`. It doesn't validate dates, because shared trips can be in the past.
  - Call `await ensureIndexes(db)` in `seed.ts` before `client.close()`.
  - In the README, under the API docs, document `/dishes`, `/trips/arrange`, `/trips/templates` and `/trips/shared`, with one `curl` example each. Add a line saying that running `npm run seed` with the Atlas `MONGODB_URI` creates the share-link expiry index.
- [ ] **Step 4: Run the tests.** Run `npm test -w @namgo/api && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add share links for trips"`

---

### Task 11: Final check

- [ ] **Step 1:** Run `npm run format && npm run lint && npm run typecheck && npm test && npm run build` (with `npm run db` running). Expected: all pass, and `apps/api/dist/index.cjs` is built.
- [ ] **Step 2:** Run `npm run seed && npm run dev -w @namgo/api`. Then post the `taste-of-namangan` template's picks with `prefs {startDate: <today>, days: 2, people: 2, …}` to `/trips/arrange?lang=uz`. Expected: 2 days. On local Docker there are no restaurants, so the dishes are in `unplaced` as `not_available` (Review Focus 1). With the Atlas `MONGODB_URI` in `apps/api/.env`, the dishes land at lunch and dinner.
- [ ] **Step 3:** Run the `code-reviewer` agent on the branch, and fix what it confirms.
- [ ] **Step 4:** Ask the user before pushing or opening the PR. The PR description notes that the web PR (PR 2) waits for the sights API.
