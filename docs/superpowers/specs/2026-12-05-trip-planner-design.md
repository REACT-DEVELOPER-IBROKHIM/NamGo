# Trip Planner design

Date: 2026-12-05. Status: approved.

## Intent

Visitors to Namangan, many of them older or not comfortable with technology, should be able to plan a visit on their own. They pick the sights, dishes and events they want, get suggestions when they're unsure, and later can have AI build a personal plan around their budget and needs.

**Goals**

- A first-time, non-technical visitor goes from an empty "My trip" to a day-by-day plan in under two minutes, without typing.
- The plan works on the day: real opening hours, travel time between stops, Directions and Call buttons, and a cost estimate in UZS.
- The plan is easy to share with family on Telegram.

**Non-goals**

- Getting to Namangan (starting city, travel mode, parking)
- Accounts and syncing across devices
- Drawing routes on the map
- Voice input
- Offline mode

**Anti-goals** (failures even if the feature "works")

- The AI names a place, price or time that isn't in our data.
- Setup feels like a long form.
- A visitor loses their trip after a reload.
- The planner is useless when the AI is down.

## Approaches considered

| Option                             | What it means                                                                                                                                                                                                                                                                         | Outcome                                                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **A. Arrange on the server**       | The phone keeps the visitor's picks and the plan. `POST /trips/arrange` turns them into days, using the data the API already holds: coordinates, opening hours, visit lengths and event dates. The AI is a second mode of the same endpoint and falls back to the rule-based planner. | **Chosen.** One planner, one plan format, tested against the real MongoDB.                                                        |
| B. Arrange in the browser          | Arranging happens on the phone.                                                                                                                                                                                                                                                       | Rejected. Every page would have to send all hours and coordinates, and the rule-based and AI planners would end up in two places. |
| C. Save every change on the server | Every edit becomes a server draft.                                                                                                                                                                                                                                                    | Rejected. With no accounts, there's no way to find a draft again on another device.                                               |

Build order chosen by the user: self-planning first, then the AI planner.

## Decisions made with the user

1. **Order.** Self-planning ships first, the AI planner second. The AI fills the same plan and uses the same editor.
2. **Data.** Sights come from a **sightseeing places API** another team is building. The fields the planner needs from it are listed below. I research and seed real **dishes**.
3. **Saving and sharing.** The trip saves automatically on the phone, with no accounts. "Share" stores an anonymous copy under a random link.
4. **Where arranging happens.** On the API (`POST /trips/arrange`). The AI is a second mode of the same endpoint and falls back to the rule-based planner.
5. **Dates.** Trips start no earlier than `today()` (`apps/web/lib/clock.ts`, which honours `DEMO_TODAY`). Festival stops and the "Festival day" ready-made trip appear only when the trip's dates overlap the festival.
6. **Release.** The web part is built now but **merged only after the sights API is live**.
7. **Out of scope: getting to Namangan.** No starting city, travel mode or parking; this is a separate project.

**What the AI can use about a visitor.** Only what they tell us or pick: dates and number of days, people, kids, older people, pace, budget, food needs, interests, their picks, and an optional note. Nothing personal is stored.

## Sight fields the planner needs (agreed with the user)

These describe the shared `Sight` type the other team builds, with the `sights` collection holding the translatable doc. Like other shared types, `Sight` has no `translations` field; the stored doc adds it.

| Field                         | Meaning                                                           |
| ----------------------------- | ----------------------------------------------------------------- |
| `slug`, `name`, `description` | Identity and text, translatable                                   |
| `category`                    | park, mosque, madrasah, museum, bazaar, monument, nature or other |
| `location`                    | GeoJSON `[lng, lat]`                                              |
| `opening_hours`               | `OpeningHours \| null`, the same type restaurants use             |
| `visit_minutes`               | Usual visit length, or `null`                                     |
| `price`                       | `{currency:"UZS", min, max} \| null`; 0 means free                |
| `good_for`                    | Any of kids, elders, little_walking, photos                       |
| `images`, `source`            | Photos and data source                                            |

**When a field is missing.**

- Visit length falls back to 60 minutes.
- Unknown hours add an "hours_unknown" warning.
- An unknown price is left out of the total, and the total is labelled "+ some entry fees unknown".

## UX for older and non-tech visitors

- **One question per screen in setup**, five steps: When, Who, Pace, Budget, Food. Each step uses big picture cards, never needs typing, and has **"I'm not sure, choose for me"** plus a large Back button. Progress shows as "Step 2 of 5".
- **Text and controls.**
  - Planner screens use a 17px minimum (`text-plan-body` 17/26, `text-plan-title` 20, in `app/styles/tokens.css`).
  - Touch targets are 48px or larger.
  - Everything saves on its own, and **Undo toasts** replace confirm dialogs.
- **"Add to my trip"** is a pill button with `aria-pressed`. It sits on:
  - Home dish cards (`TrendingRow`, as a client island)
  - `FestivalHero`
  - `EventRow` (changed to the stretched-link layout `FestivalHero` uses, because a button can't sit inside a `<Link>`)
  - the map's `HotelCard` (it sets the trip's hotel)
  - sight and dish cards on the pick screen
- **Ready-made trips:** "Taste of Namangan", "Family with kids", "Easy pace, little walking", and "Festival day" only when dates overlap the festival.
- **The plan is a timeline.**
  - Big day tabs.
  - Each stop shows the time, an icon, the title, a one-line reason, the cost, and big **Directions** and **Call** buttons.
  - The time between stops shows as "🚶 8 min walk" or "🚕 12 min by taxi".
  - Closed-day and unknown-hours warnings.
  - A **Swap** button on suggested meals.
  - A cost card showing "about X–Y UZS for N people", using the existing currency converter.
  - **Share:** Web Share API, falling back to Copy link and Telegram (`t.me/share/url`).
  - A **print** stylesheet.

```
My trip (empty)                      My trip (plan)
┌──────────────────────────┐        ┌──────────────────────────┐
│ Plan your visit          │        │ [Day 1 · Sat] [Day 2]    │
│ ┌──────┐ ┌──────┐        │        │ 09:30  🏛 Mulla Kirgiz    │
│ │Taste │ │Family│ ready- │        │   Built in 1910 …        │
│ │of Nam│ │+kids │ made   │        │   [Directions] [⋯]       │
│ └──────┘ └──────┘        │        │   🚶 6 min walk           │
│ [ Choose places myself ] │        │ 12:30  🍚 Plov · Choyxona │
│ [ ✨ Let AI plan (soon) ] │        │   Suggested · [Swap]     │
└──────────────────────────┘        │ Total ≈ 450–600k UZS     │
                                    │ [Share] [Print]          │
                                    └──────────────────────────┘
```

## Milestone 1: self-planning

### PR 1: API (`feat/trip-planner-api`)

**Shared types** go in `packages/shared/src/index.ts`. All changes are additions.

- **`Dish`:**
  - slug, name, description
  - `price {min, max}` for one portion
  - `meal` (breakfast, lunch or dinner), `vegetarian`
  - `served_at`: restaurant slugs where the dish is known to be served
  - `served_by_cuisine`: a fallback, matched against `Restaurant.cuisines`
  - `source`
  - Dish slugs reuse the existing trending slugs (`wedding-plov`, `tandir-somsa`, …), so Home cards and `lib/dish-photos.ts` map to them directly.
- **`CityEvent`** gains optional `location`, `startTime` and `minutes`, all additions.
- **Trip input types:**
  - `TripPick {kind: "sight"|"restaurant"|"event"|"dish"|"hotel"; slug}`.
  - `TripPrefs`:
    - `startDate`, `days` (1 to 7), `people` (1 to 10)
    - `withKids`, `withElders`
    - `pace` (relaxed, normal or busy)
    - `budget` (economy, mid or premium)
    - `vegetarian`
    - `interests`: food, history, festival, nature, shopping, photos
- **`TripLayout`:** `{days: {stops: {kind, slug, dish?}[]}[]}`. This is the trip with no text in it, so it works in every language. It is what the phone and share links store.
- **Trip output types:**
  - `TripStop`:
    - `kind` (any pick kind, plus `"meal"` and `"rest"`), `slug`, `title`
    - `start` as `HH:MM`, `minutes`
    - `location`, `phone`, `reason`
    - `cost`, `dish?`
    - `suggested`, `alternatives` (up to 3 restaurant slugs, used by Swap)
    - `travelNext?`, `warnings`
  - `TripDay {date, stops}`.
  - `Trip`:
    - `version: 1`, `days`, `layout`
    - `unplaced: {pick, reason: "closed"|"no_room"|"not_available"}[]`
    - `cost {min, max, unknownFees}`
    - `plannedBy: "auto"|"ai"`, `notice?`
- **Requests and the rest:**
  - `ArrangeRequest {prefs; picks; layout?}`. With a `layout`, the server uses **keep-order mode**: it keeps the visitor's order and recomputes times, travel, warnings and cost. Edits, a language switch and shared links all use it.
  - `TripTemplate`.
  - `SharedTripRequest {prefs, layout}`.
  - `Translatable` doc aliases for dishes and templates, in `apps/api/src/i18n.ts`.

**New API files** (`apps/api/src/`)

- `dishes.ts`
  - `GET /dishes`
  - `GET /dishes/:slug`, which adds up to 5 restaurants serving the dish. These come from `served_at`, otherwise from a cuisine match, then sorted by rating.
- `planner/constants.ts`
  - `CITY_CENTRE`, matching the map's starting point `[71.648, 41.008]`.
  - Budget bands. These are my numbers, to be tuned against the restaurant data:

    | Budget  | Meal per person  | Hotel per night  |
    | ------- | ---------------- | ---------------- |
    | Economy | ≤ 60k UZS        | ≤ 400k UZS       |
    | Mid     | 60–150k UZS      | 400–900k UZS     |
    | Premium | 150k UZS or more | 900k UZS or more |

  - Pace caps:

    | Pace    | Day runs    | Visits a day |
    | ------- | ----------- | ------------ |
    | Relaxed | 10:00–18:00 | up to 3      |
    | Normal  | 09:30–20:00 | up to 4      |
    | Busy    | 09:00–21:00 | up to 6      |

    Visits mean sights and events; meals don't count toward the cap.
- `planner/catalog.ts` loads the picked documents, plus candidate restaurants for suggestions. Candidates leave out restaurants with `location_precise: false` or no price.
- `planner/arrange.ts` is a **pure** function, `arrange(catalog, request, locale) → Trip`. Results are deterministic, with ties broken by slug.
  1. **Events** are fixed first, on the dates the event runs and at its `startTime`. The festival goes in **once per trip**, at the first good slot. Repeating evening events appear on each day only when picked.
  2. **Sights** are spread evenly across days: each is assigned to the nearest cluster in turn, up to the pace cap. Each day is then ordered by nearest neighbour, starting from the hotel or `CITY_CENTRE`.
  3. **Timeline.** A time cursor starts at the day's opening time.
     - A sight that would be closed then, or would overlap a fixed event, moves to the next valid spot on that day.
     - Failing that, it moves to another day; failing that, it goes to `unplaced`.
     - Opening hours are checked against the visit's whole span. Weekdays come from the `YYYY-MM-DD` string at fixed UTC+5.
  4. **Meals.** When the cursor passes 12:30 it inserts lunch, and at 18:30 dinner.
     - Breakfast is added only when a hotel is set: "Breakfast at your hotel", with no cost.
     - Picked dishes go to the right meal at the nearest open restaurant that serves them. If none serves it, the dish is `unplaced` as `not_available`.
     - An empty meal gets a `suggested` restaurant near the previous stop, within the budget band, plus 3 `alternatives`.
  5. **Travel.** Distance is straight-line (haversine).
     - A walk covers up to 1.2 km at 4 km/h. With `withElders` or a relaxed pace, the limit drops to 0.6 km.
     - Beyond that it's a taxi at 25 km/h plus 5 minutes.
  6. **Rest.** A rest stop at 14:00–15:30 on relaxed pace or with `withElders`.
  7. **Suggestions are ranked** by interests and `good_for`, matched against `withKids` and `withElders`, plus rating.
  8. **Cost:**
     - entry fees × people
     - meal band × people (a dish's own price isn't added again)
     - hotel price × (days − 1) nights × ⌈people / 2⌉ rooms
- `opening-hours.ts`:
  - Export `WEEKDAYS` and `toMinutes`.
  - Add `isOpenDuring(hours, date, start, minutes)`, built from the same logic as `isOpenAt`.
- `trips.ts`, with Hono's `bodyLimit` set to 32 KB:
  - `POST /trips/arrange?lang=` validates dates (from today on, at most 7 days), at most 40 picks, and known values only.
  - `GET /trips/templates?lang=`.
  - `POST /trips/shared` stores `{prefs, layout, createdAt}` and returns an id: 12 characters of base62 from `crypto.randomBytes`.
  - `GET /trips/shared/:id?lang=` re-arranges the stored trip in the reader's language.
- `ensureIndexes(db)`:
  - a unique `id` index on `shared_trips`, and a TTL index on `createdAt` (365 days)
  - unique slugs on `dishes` and `trip_templates`
  - It's called from `seed.ts` and documented in the README for Atlas.
- `app.ts` adds `app.route("/dishes", …)` and `app.route("/trips", …)`.
- `seed.ts` adds:
  - about 12 researched Namangan dishes, each with its source
  - 4 trip templates
  - optional event locations and times for the seeded events

**Tests** (`apps/api/test/`, real MongoDB, each file with its own database such as `namgo_test_trips`; tests are written first)

- **`arrange.test.ts`** covers:
  - a closed day moves a sight
  - "no room" when the cap is reached
  - the relaxed-pace cap
  - a dish placed at a restaurant that serves it
  - a dish with no restaurant is unplaced
  - the festival appears once
  - older visitors get shorter walks
  - keep-order mode keeps the order
  - cost
  - the same input always gives the same plan
- **`trips.test.ts`** covers:
  - validation, including past dates
  - templates
  - a shared trip saved then read back in another language
  - an unknown id returns 404
  - the body limit
- **`dishes.test.ts`**.

### PR 2: Web (`feat/trip-planner-web`), merged after PR 1 and the sights API are live

- **Data access**
  - `lib/api.ts` gets `getDishes`, `getDish`, `getSights` (a 404 means an empty list), `getTripTemplates`, `arrangeTrip`, `shareTrip` and `getSharedTrip`.
  - `lib/trip/actions.ts` holds the server actions that call them.
- **State**
  - `lib/trip/store.ts` is a Zustand store using `persist` (key `namgo-trip-v1`, with `skipHydration` plus a hydrated flag). It holds `picks`, `prefs`, `layout`, the cached `trip` and `lastUndo`. Changing the language re-arranges the trip.
  - `lib/trip/edit.ts` holds pure functions on the layout: move up or down, move to a day, remove, swap. They use relative imports so `node --test` can run them.
- **Components** in `components/trip/`:
  - `TripScreen` (client, shows a skeleton until the stored trip loads)
  - `AddToTripButton`, `UndoToast`, `TemplateCard`, `PickCard`, `StepScreen`
  - `DayTabs`, `StopRow`, `TravelLeg`, `CostCard`, `ShareSheet`
  - `PlanMap`, which reuses `CityMap` with numbered pins
- **Routes**
  - `app/(tabs)/trip/page.tsx` renders `TripScreen`: the empty state, the picks list with **"Arrange my days"**, or the plan.
  - `app/(screens)/trip/setup/[step]/page.tsx`.
  - `app/(screens)/trip/pick/page.tsx`: Sights, Dishes and Events tabs, with "Suggested for you" first. Dish detail shows "Where to eat it".
  - The existing stub `app/(screens)/itinerary/[id]/page.tsx` becomes the read-only shared plan, with **"Copy to my trip"**.
  - The stub `app/(screens)/events/[id]/plan` redirects to setup with the event already picked.
- **Text and print.** Extend the existing `trip` section in `dictionaries/en.ts` and mirror it in `uz.ts` and `ru.ts`. Add `@media print` to `globals.css`.

## Milestone 2: AI planner

### PR 3: API

- **New request fields:**
  - `mode: "ai"` and `note?` (300 characters at most) on `ArrangeRequest`
  - `adjust?: string`, a change request about the current layout ("make day 2 more relaxed")
- **`planner/ai.ts`:**
  - `claudePlanner(db, {client?})` returns a `PlanTrip`. It's injected into `createApp` as a fourth parameter, so tests can use a scripted fake client, as `guide.test.ts` does.
  - **The model never writes the itinerary.** It receives a compact catalog as a cached system block, plus prefs, picks, note and adjust. It must call one strict tool, `submit_plan`. Its `slug` inputs are limited to catalog slugs, so it outputs only a layout with a reason for each stop.
  - The server then runs **keep-order `arrange`**, which sets times and travel, checks opening hours and drops anything invalid.
- **Model:** `claude-haiku-5-5` at low effort, the same as the Guide; upgrade if quality is weak. Read the `claude-api` skill before writing this code.
- **Time limit:** 20 seconds via `AbortSignal`, inside Lambda's 29. On failure, return the rule-based plan with `notice: "ai_unavailable"`.
- **Tests** cover a valid plan, an invalid slug being dropped, and a timeout falling back.

### PR 4: Web

- "Let AI plan for me" on the empty state, and "Let AI finish my plan" from the picks list. Both use the same five setup steps plus an optional "Anything else?" box.
- A friendly progress screen and a "Planned by NamGo AI" badge.
- A "Change something" box with quick buttons: More relaxed, Cheaper, More food, Good for kids.

## Out of scope

- Getting to Namangan, travel mode and parking
- Accounts and syncing across devices
- Drawing routes on the map
- Voice input
- Offline mode

## Verification

- **Every PR:** run `npm run format`, `npm run typecheck`, `npm test` (with `npm run db` running) and `npm run build`.
- **API:** add a `.http`-style section to the README. Run `curl` against `POST /trips/arrange` with a template's picks on local Docker after `npm run seed`. Restaurant suggestions need the Atlas `MONGODB_URI` in `apps/api/.env`.
- **Web** (`npm run dev`, driven with the `run` skill):
  1. Pick a ready-made trip and arrange it.
  2. Add a dish from Home, and check it lands in a meal at a restaurant that serves it.
  3. Remove a stop, then Undo.
  4. Reload, and the trip is still there.
  5. Share, open the link in a private window, and use Copy to my trip.
  6. Switch between uz, ru and en, and check the plan's text changes.
  7. Use the keyboard only.
  8. Use a phone-width screen with text zoom at 200%.
  9. Check print preview.
  10. Set `DEMO_TODAY=2026-06-01` and check that the Festival day trip appears.
- **AI:** with `AI_PROVIDER_KEY` set, plan 2 days for a family on a mid budget. Without the key, check the fallback plan and its notice.
- **Before each PR:** run the `code-reviewer` agent.

## Calls I made (please check)

- **Language-neutral `layout`:** stored on the phone and in share links, re-arranged on the server for each language. Keep-order mode therefore moves into milestone 1.
- **Festival once per trip;** optional location and start time added to events.
- **Budget bands in UZS,** as in the table above.
- **Shared links kept 365 days;** the AI note is never stored.
- **Hotel as the base,** not a stop: nights are days − 1, and breakfast happens only when a hotel is set.
- **Halal isn't asked,** since it's the default in Namangan; only vegetarian is asked.
- **`vegetarian`, `interests` and `withKids` don't change the rule-based plan.** The API accepts them for the web pick screen and the coming AI planner, but the rule-based planner doesn't use them to arrange a trip.
