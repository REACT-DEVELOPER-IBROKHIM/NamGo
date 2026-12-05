# Trip Planner Web Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Visitors can plan their Namangan trip on the "My trip" tab without help. They start from a ready-made trip or choose places themselves, answer five one-tap questions, then get a day-by-day plan. They can edit it with Undo, see it in their language, share it as a link, and print it.

**Architecture:**

- **Planning happens on the API.** The `/trips` and `/dishes` endpoints from PR #33 do all the arranging. The web app never arranges anything itself.
- **Only server code calls the API.** Client components use server actions in `lib/trip/actions.ts`.
- **The trip lives on the phone.** A persisted Zustand store holds the picks, preferences, layout and the cached `Trip`.
- **The layout carries no text.** Every edit and every language switch sends `layout` back to the API (keep-order mode), and the API returns the timed trip in the reader's language.
- **Shared links are stored by the API.** They are read on the server by the existing `/itinerary/[id]` route.

**Tech Stack:**

- Next.js 16 App Router, React 19, Tailwind 4, Zustand 5 with `persist`
- `node --test` for the web's pure functions in `lib/**/*.test.ts`
- Hono and the real MongoDB for the API task

**Spec:** `docs/superpowers/specs/2026-12-05-trip-planner-design.md`, sections "UX for older and non-tech visitors" and "PR 2: Web". It argues from the API merged in PR #33.

## Global Constraints

- **Server-only API calls.** Only server code calls the API: `lib/api.ts` (`import "server-only"`), server components and server actions. `API_URL` never reaches the browser, and there is no CORS.
- **Read the docs first.** This Next.js has breaking changes. Before writing route, layout or server-action code, read the matching guide in `apps/web/node_modules/next/dist/docs/` (see `apps/web/AGENTS.md`). Typed route props use the global `PageProps<"/route">`, as `app/(screens)/events/[id]/plan/page.tsx` does.
- **Text size.** Planner screens use text no smaller than 17px. Add `--text-plan-body: 17px` (line height 26px) and `--text-plan-title: 20px` to `app/styles/tokens.css`, and use `text-plan-body` / `text-plan-title` for planner copy. Use the existing tokens only for small meta under 17px, such as a time label next to plan-body text.
- **Touch targets** are 48px or larger (`min-h-12`, `size-12`).
- **No confirm dialogs.** Every destructive action is undoable, through an **Undo toast** shown for 6 seconds in an `aria-live="polite"` region.
- **"Add to my trip"** is a pill `<button>` with `aria-pressed`. A button can never sit inside a `<Link>`.
- **Persisted store.** The Zustand `persist` key is `namgo-trip-v1`, with `version: 1` and `skipHydration: true`, plus a `hydrated` flag. Screens show a skeleton until `hydrated` is true.
- **Translations.** Every new string goes in `lib/i18n/dictionaries/en.ts` and is mirrored in `uz.ts` (Latin script, ʻ U+02BB, ʼ U+02BC) and `ru.ts`. Typecheck fails if any language is missing one.
- **Tested files.** Files in `lib/trip/` that have tests use relative `.ts` imports and never import `server-only`, `next/*` or `@/` paths, so `node --test` can run them.
- **API limits to respect in the UI:**
  - `days` 1–7, `people` 1–10
  - at most 40 picks and at most 12 stops a day
  - `startDate` no earlier than today, as given by `today()` from `lib/clock.ts`, which honours `DEMO_TODAY`
- **Ready-made trips.** A template with `festival: true` is shown only when the trip dates overlap a featured event (`isFeatured`).
- **Share.** Use the Web Share API, falling back to Copy link and Telegram (`https://t.me/share/url?url=<encoded>&text=<encoded>`). The link is `<origin>/itinerary/<id>`.
- **Order on screen.** Stops show in layout order, even when a "late" event's time is earlier than the stop before it (Ruling 31 of PR 1).
- **Commits.** Every commit message ends with a blank line and `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Checks.** Before a task is done, run `npm run format`, `npm run lint`, `npm run typecheck`, `npm test` (with `npm run db` up) and `npm run build` from the repo root.

## Review Focus

1. **Bad stored data.** A trip saved by an older app version, or broken JSON in localStorage, must load as an empty trip and never crash the tab. Test: `sanitize` in Task 3.
2. **Arranging fails** (offline, API 500, 400). The previous plan and picks stay unchanged, and a friendly message plus a Retry button shows. Test: `applyArrange` keeps the state on `{ ok: false }` in Task 3.
3. **Moving a stop into a full day** (12 stops). The move is refused, so the API never gets a 400. Test in Task 4.
4. **Opening a shared link whose dates are past.** "Copy to my trip" moves the start to today, keeping the number of days. Test: `copyStart` in Task 2.
5. **Two quick taps on "Arrange my days" or Swap.** Only one request goes out, because the button is disabled while pending. Task 8 checks this by hand, since component tests aren't set up.

## File Structure

| File                                                | Responsibility                                                                                                                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/api/src/planner/keep-order.ts`                | Task 1 only: the two fixes left over from PR 1                                                                                                                     |
| `apps/web/lib/api.ts`                               | Fetch functions for dishes, templates, arrange, share and shared trips                                                                                             |
| `apps/web/lib/trip/actions.ts`                      | `"use server"`: `arrangeTripAction`, `shareTripAction`                                                                                                             |
| `apps/web/lib/trip/dates.ts` (+ test)               | Date maths: trip dates, overlap, festival templates, copy start                                                                                                    |
| `apps/web/lib/trip/state.ts` (+ test)               | Pure trip state: picks, default prefs, sanitize, apply results                                                                                                     |
| `apps/web/lib/trip/store.ts`                        | Zustand store with `persist`, undo, hydration                                                                                                                      |
| `apps/web/lib/trip/edit.ts` (+ test)                | Pure layout edits: move, move to day, remove, swap                                                                                                                 |
| `apps/web/lib/trip/suggest.ts` (+ test)             | "Suggested for you" lists on the pick screen                                                                                                                       |
| `apps/web/lib/trip/names.ts` (+ test)               | Display names for picks, built from catalogs                                                                                                                       |
| `apps/web/components/trip/*`                        | UI: TripHydrator, AddToTripButton, UndoToast, TripScreen, TemplateCard, PickList, StepScreen, DayTabs, StopRow, TravelLeg, CostCard, ShareSheet, PickCard, PlanMap |
| `apps/web/app/(tabs)/trip/page.tsx`                 | Server: loads catalogs and renders `TripScreen`                                                                                                                    |
| `apps/web/app/(screens)/trip/setup/[step]/page.tsx` | The five setup steps                                                                                                                                               |
| `apps/web/app/(screens)/trip/pick/page.tsx`         | Sights, Dishes and Events tabs                                                                                                                                     |
| `apps/web/app/(screens)/dishes/[slug]/page.tsx`     | Dish detail with "Where to eat it"                                                                                                                                 |
| `apps/web/app/(screens)/itinerary/[id]/page.tsx`    | Read-only shared plan with "Copy to my trip"                                                                                                                       |
| `apps/web/app/(screens)/events/[id]/plan/page.tsx`  | Redirects to setup with the event picked                                                                                                                           |

---

### Task 1: API: two leftovers from PR 1

These carry out Rulings 28 and 30 of PR 1. Both are backward compatible.

**Files:**

- Modify: `apps/api/src/planner/keep-order.ts` (`reportCut`, and the `late` line in the day loop)
- Test: `apps/api/test/arrange.test.ts`

- [ ] **Step 1: Write the failing tests.** Use the existing builders in `test/fixtures/trip.ts`.
  - `test("an event that is the day's first stop is never late")`: prefs `pace: "relaxed"` (day starts 10:00), with one event `startTime: "09:00"` and `minutes: 60`, picked and placed by a `layout` of `[[{kind:"event",slug}]]`. Assert that the stop's `start` is `"09:00"` and its `warnings` don't include `"late"`.
  - `test("a suggested meal on a cut day isn't reported as a pick")`: a layout of 2 days, where day 2 is `[{kind:"meal",meal:"lunch",at:"restaurant",slug:"r1",suggested:true}]`, sent with `prefs.days: 1`. Assert that `unplaced` has no item with `pick.slug === "r1"`. A non-suggested restaurant meal on that day is still reported as `{kind:"restaurant"}` with `no_room`, so keep the existing test at that point green.
- [ ] **Step 2: Run them and see them fail.** Run `npm test -w @namgo/api -- test/arrange.test.ts`. Both new tests should fail.
- [ ] **Step 3: Fix.**
  - `late` applies only when a stop is already in `stops` for that day (`stops.length > 0`).
  - In `reportCut`'s `pickOf`, a meal with `suggested === true` and no `dish` returns `null`.
  - Update the README line on `unplaced`/`warnings` if its wording no longer matches.
- [ ] **Step 4: Run the API tests and see them pass.** Run `npm test -w @namgo/api`.
- [ ] **Step 5: Commit** with the message "Don't flag a day's first event late, or report suggested meals on cut days".

### Task 2: Data access, dates and plan text sizes

**Files:**

- Modify: `apps/web/lib/api.ts`, `apps/web/app/styles/tokens.css`
- Create: `apps/web/lib/trip/actions.ts`, `apps/web/lib/trip/dates.ts`, `apps/web/lib/trip/dates.test.ts`

**Interfaces (Produces):**

- `lib/api.ts`. Each function uses the existing `localized` helper for `lang`, except `shareTrip`:
  - `getDishes(): Promise<Dish[]>`
  - `getDish(slug: string): Promise<DishDetail | null>` (a 404 gives `null`)
  - `getTripTemplates(): Promise<TripTemplate[]>`
  - `arrangeTrip(request: ArrangeRequest): Promise<Trip>`
  - `shareTrip(request: SharedTripRequest): Promise<{ id: string }>`, which takes no lang
  - `getSharedTrip(id: string): Promise<SharedTrip | null>` (a 404 gives `null`)
  - The two POSTs share one helper: `apiPost<T>(path, body)`. It throws `ApiError(path, status, "POST")`, like `askAssistant` does; refactor `askAssistant` onto it.
- `lib/trip/actions.ts` (`"use server"`):
  - `arrangeTripAction(request: ArrangeRequest): Promise<ArrangeResult>`, where `ArrangeResult = { ok: true; trip: Trip; locale: Locale } | { ok: false }`. The locale comes from `getLocale()`. Errors are logged with `console.error` and return `{ ok: false }`.
  - `shareTripAction(request: SharedTripRequest): Promise<{ ok: true; id: string } | { ok: false }>`
- `lib/trip/dates.ts` works on `YYYY-MM-DD` strings in UTC, like `lib/event-status.ts`:
  - `addDays(date: string, n: number): string`
  - `tripEnd(startDate: string, days: number): string`, the last day (inclusive)
  - `overlaps(aStart, aEnd, bStart, bEnd): boolean`, inclusive
  - `visibleTemplates(templates: TripTemplate[], events: Pick<CityEvent,"isFeatured"|"startDate"|"endDate">[], startDate: string, days: number): TripTemplate[]` drops a `festival: true` template unless a featured event overlaps the trip. It keeps `rank` order.
  - `copyStart(startDate: string, today: string): string` returns `today` when `startDate < today`, otherwise `startDate`.

- [ ] **Step 1: Write the failing tests** in `lib/trip/dates.test.ts`:
  - `addDays("2026-12-31", 1) === "2027-01-01"`
  - `tripEnd("2026-12-05", 1) === "2026-12-05"` and `tripEnd("2026-12-05", 3) === "2026-12-07"`
  - `overlaps` is true for ranges that touch on one day, and false for ranges a day apart
  - `visibleTemplates`: with the featured event `2026-05-24..2026-07-12`, a festival template is kept for a trip from `2026-06-01` (2 days) and dropped for one from `2026-12-05`. A non-festival template is kept for both.
  - `copyStart("2026-01-10", "2026-12-05") === "2026-12-05"` and `copyStart("2026-12-20", "2026-12-05") === "2026-12-20"`
- [ ] **Step 2: Run them and see them fail.** Run `npm test -w @namgo/web`.
- [ ] **Step 3: Implement** `dates.ts`, the `lib/api.ts` functions, `actions.ts`, and the two tokens. The tokens go next to `--text-body-lg`, with `--text-plan-body--line-height: 26px` and `--text-plan-title--font-weight: 700`, so the font weight matches `--text-form-title`.
- [ ] **Step 4: Run the tests and see them pass**, then run `npm run typecheck`.
- [ ] **Step 5: Commit** with the message "Add trip and dish data access".

### Task 3: Trip state and the persisted store

**Files:**

- Create: `apps/web/lib/trip/state.ts`, `apps/web/lib/trip/state.test.ts`, `apps/web/lib/trip/store.ts`, `apps/web/components/trip/TripHydrator.tsx`
- Modify: `apps/web/app/layout.tsx` (mount `<TripHydrator />` once)

**Interfaces (Produces):**

- `state.ts`:
  - The state type:

    ```ts
    export type TripState = {
      picks: TripPick[];
      prefs: TripPrefs | null;
      layout: TripLayout | null;
      trip: Trip | null;
      tripLocale: Locale | null;   // the language `trip` is in
      stale: boolean;              // picks changed after the last arrange
    };
    ```
  - `EMPTY_TRIP: TripState`
  - `defaultPrefs(today: string): TripPrefs` gives `{ startDate: today, days: 2, people: 2, withKids: false, withElders: false, pace: "normal", budget: "mid", vegetarian: false, interests: [] }`.
  - `hasPick(picks, pick): boolean`
  - `togglePick(state, pick): TripState`:
    - It adds or removes the pick.
    - A hotel pick replaces any other hotel pick.
    - When the trip already has a `layout`, it sets `stale: true`.
    - A 41st pick is refused: the state comes back unchanged.
  - `applyArrange(state, result: ArrangeResult, picks?: TripPick[]): TripState`. Bring `ArrangeResult` in with `import type` only: `actions.ts` is server code and must not load under `node --test`.
    - On `ok`, it sets `trip`, `layout: trip.layout`, `tripLocale`, `stale: false` and, if given, `picks`.
    - On `!ok`, it returns `state` unchanged.
  - `picksFromLayout(layout: TripLayout, hotel: string | null): TripPick[]` gives the sights, events, dish picks (`meal.dish`) and non-suggested restaurant meals, plus the hotel, without duplicates. It is used by "Copy to my trip".
  - `sanitize(persisted: unknown): TripState` returns `EMPTY_TRIP` unless the value has the right top-level shape: `picks` an array of `{kind, slug}` with a known kind, `prefs` null or an object, `layout` null or an array of arrays, `trip` null or an object with `version === 1`.
- `store.ts`:
  - `useTripStore`: `TripState` plus:
    - `hydrated: boolean`
    - `undo: TripState | null`
    - `toggle(pick)`
    - `setPrefs(prefs)`
    - `commit(next: TripState)`, which saves the current state to `undo` before replacing it
    - `undoLast()`
    - `clear()`, which commits `EMPTY_TRIP`
  - `persist` options:
    - `name: "namgo-trip-v1"`, `version: 1`, `skipHydration: true`
    - `partialize` stores only the `TripState` fields
    - `merge` runs `sanitize`
    - `onRehydrateStorage` sets `hydrated`
- `TripHydrator` is a client component that calls `useTripStore.persist.rehydrate()` once in an effect and renders nothing.

- [ ] **Step 1: Write the failing tests** in `state.test.ts`:
  - `togglePick` adds and then removes the same pick
  - two hotel picks leave only the second
  - the 41st pick is refused
  - toggling with a layout sets `stale`
  - `applyArrange` with `{ok:false}` returns the very same object
  - `applyArrange` with `{ok:true}` copies `trip.layout` into `layout`
  - `picksFromLayout` skips suggested meals and rest stops and includes `meal.dish` as a dish pick
  - `sanitize` handles `null`, `"x"`, `{picks:"a"}` and `{trip:{version:2}}`, giving `EMPTY_TRIP` for each, and a valid state round-trips unchanged
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement** `state.ts`, `store.ts` and `TripHydrator`, then mount it in `app/layout.tsx` inside `LocaleProvider`.
- [ ] **Step 4: Run the tests and see them pass**, then run `npm run typecheck`.
- [ ] **Step 5: Commit** with the message "Keep the trip on the phone".

### Task 4: Layout edits

**Files:** Create `apps/web/lib/trip/edit.ts` and `apps/web/lib/trip/edit.test.ts`.

**Interfaces (Produces).** All functions are pure, return a new layout, and return the same layout unchanged when the move is impossible:

- `MAX_STOPS_PER_DAY = 12`
- `moveUp(layout, day, index)` and `moveDown(layout, day, index)` work within a day. At the edges they change nothing.
- `moveToDay(layout, day, index, toDay)` appends the stop to `toDay`. It is refused when `toDay` already has 12 stops or doesn't exist.
- `removeStop(layout, day, index)`
- `swapRestaurant(layout, day, index, slug)` works only on a meal stop with `at: "restaurant"`. It replaces `slug` and keeps `meal`, `dish` and `suggested`.
- `pickOfStop(stop: LayoutStop): TripPick | null` gives the pick that removing this stop should also remove from `picks`:
  - a sight or event gives itself
  - a meal with `dish` gives the dish pick
  - a non-suggested restaurant meal gives the restaurant pick
  - anything else gives `null`

- [ ] **Step 1: Write the failing tests:**
  - each move on a 2-day layout
  - `moveUp` at index 0 returns the same layout
  - `moveToDay` into a 12-stop day returns the same layout
  - `swapRestaurant` on a sight returns the same layout
  - `swapRestaurant` keeps `dish`
  - `pickOfStop` covers each kind
- [ ] **Step 2: Run them and see them fail.** **Step 3: Implement.** **Step 4: Run them and see them pass.**
- [ ] **Step 5: Commit** with the message "Add trip layout edits".

### Task 5: "Add to my trip" and Undo

**Files:**

- Create: `apps/web/components/trip/AddToTripButton.tsx`, `apps/web/components/trip/UndoToast.tsx`
- Modify:
  - `apps/web/components/home/TrendingRow.tsx`
  - `apps/web/components/home/EventRow.tsx`
  - `apps/web/components/home/FestivalHero.tsx`
  - `apps/web/components/map/HotelCard.tsx`
  - the dictionaries
  - `apps/web/lib/trip/store.ts` (adds `toastAt`)
  - `apps/web/app/(tabs)/layout.tsx` and `apps/web/app/(screens)/layout.tsx` (mount `UndoToast`)

**Interfaces (Produces):**

- `AddToTripButton({ pick, name, tone?: "light" | "dark" })` is a client component:
  - Before `hydrated`, it renders disabled.
  - It has `aria-pressed={hasPick}`, a 48px height and a pill shape.
  - Its label is `t.trip.add` ("Add to my trip") or `t.trip.added` ("In my trip ✓").
  - It calls `toggle(pick)`. On removing, it shows the Undo toast.
  - `name` goes in its accessible label: `t.trip.addLabel(name)`.
- `UndoToast` is a client component mounted once in `app/(tabs)/layout.tsx` and `app/(screens)/layout.tsx`:
  - It shows `t.trip.undo.message` with an Undo button for 6 seconds after any `commit` or remove.
  - Undo calls `undoLast()`.
  - It renders in an `aria-live="polite"` region above the tab bar.
  - To trigger it, add a `toastAt: number | null` field to the store, not persisted, which `commit` and `toggle` (on removal) set to `Date.now()`.

**Changes:**

- **`TrendingRow`:** each card gets `<AddToTripButton pick={{kind:"dish", slug:item.slug}} name={item.dish} />` under the place name. The row stays a server component.
- **`EventRow`:** switch to the stretched-link layout `FestivalHero` uses:
  - The `<li>` content becomes an `<article className="relative isolate ...">`.
  - The title becomes the `<Link>` with `after:absolute after:inset-0`.
  - The button is `relative z-10`.
- **`FestivalHero`:** add `AddToTripButton` with `tone="dark"` beside the "Plan my visit" link. Hide it once the event has ended.
- **`HotelCard`:** add `<AddToTripButton pick={{kind:"hotel", slug:hotel.slug}} name={hotel.name} />` next to Directions and Call.
- **Dictionaries** (en, uz, ru): add `trip.add`, `trip.added`, `trip.addLabel(name)`, `trip.undo.message`, `trip.undo.action`.

- [ ] **Step 1: Build the components and edits.** Run `npm run typecheck`.
- [ ] **Step 2: Check it in the browser.** Run `npm run dev` and use the `run` skill. On Home, add a dish, reload, and it still shows "In my trip". Remove it, and Undo brings it back. Tab through an EventRow, and the link and the button get separate focus.
- [ ] **Step 3: Commit** with the message "Add places to the trip from Home and the map".

### Task 6: My trip tab (empty state, ready-made trips, picks list)

**Files:**

- Create:
  - `apps/web/lib/trip/names.ts`, `apps/web/lib/trip/names.test.ts`
  - `apps/web/components/trip/TripScreen.tsx`, `TemplateCard.tsx`, `PickList.tsx`
- Modify: `apps/web/app/(tabs)/trip/page.tsx` and the dictionaries

**Interfaces:**

- `names.ts`: `pickKey(pick: TripPick): string` gives `"kind:slug"`. `buildNames(catalogs: { dishes?: Dish[]; sights?: {slug,name}[]; events?: CityEvent[]; restaurants?: {slug,name}[]; hotels?: {slug,name}[] }): Record<string, string>`.
- `page.tsx` (server) loads, in parallel:
  - `getTripTemplates()`, `getEvents()`, `getDishes()`, `getSights()`, `getRestaurants()` and `getHotels()`, each `.catch(orNull)` as in `app/(tabs)/map/page.tsx`
  - `today()`
  - the USD rate from `getExchangeRates()`

  It renders `<TripScreen templates events names today usdRate />`.
- `TripScreen` (client) branches:
  - **Not hydrated:** `PageSkeleton`.
  - **No picks and no trip:** the empty state. It has "Plan your visit", then `TemplateCard`s from `visibleTemplates(templates, events, prefs?.startDate ?? today, prefs?.days ?? 2)`, then a large "Choose places myself" link to `/trip/pick`, and a disabled "✨ Let AI plan for me" with "Coming soon".
  - **Picks and no trip:** `PickList`, with names from `names` and a fallback to the slug. Each pick has a 48px remove button that shows the Undo toast. Below it, a large **"Arrange my days"** button:
    - With no `prefs`, it goes to `/trip/setup/when`.
    - Otherwise it calls `arrangeTripAction({ prefs, picks })` and commits `applyArrange`. It is disabled while pending, and on `{ok:false}` it shows `t.trip.arrangeFailed` with a Retry button.
  - **Trip:** the plan view from Task 8. Until Task 8, render a plain placeholder heading in that branch.
- **`TemplateCard` tap:**
  - It sets `prefs = { ...(prefs ?? defaultPrefs(today)), ...template.prefs }` and `picks = template.picks` (keeping any hotel pick).
  - Then it arranges at once and commits, with Undo available.
  - A ready-made trip never forces the five steps; the plan view offers "Change" (Task 8).

- [ ] **Step 1: Write the failing `names.test.ts`:** `buildNames` keys each catalog by kind and leaves out catalogs that are null.
- [ ] **Step 2: Run it and see it fail.** **Step 3: Implement** everything above, plus the en, uz and ru strings. **Step 4: Run the tests and typecheck.**
- [ ] **Step 5: Check it in the browser.** The empty state shows 3 templates (no Festival day in December). Tapping "Taste of Namangan" shows a trip. Adding 2 Home dishes, then going to My trip, lists them with "Arrange my days".
- [ ] **Step 6: Commit** with the message "Show ready-made trips and picks on My trip".

### Task 7: The five setup steps

**Files:**

- Create: `apps/web/app/(screens)/trip/setup/[step]/page.tsx`, `apps/web/components/trip/StepScreen.tsx`
- Modify: `apps/web/app/(screens)/events/[id]/plan/page.tsx` and the dictionaries

**Interfaces:**

- `STEPS = ["when", "who", "pace", "budget", "food"] as const`. An unknown step calls `notFound()`. The page passes `step`, `today` and `searchParams.pick` to `StepScreen`.
- `StepScreen` (client) works on a draft `TripPrefs`, starting from the store's `prefs ?? defaultPrefs(today)`.
- On mount, when `pick` is `"event:<slug>"`, it adds that event pick if it's missing.
- **Layout:**
  - At the top: "Step N of 5" and a large Back button. On step 1 Back goes to `/trip`; on later steps it goes to the previous step.
  - At the bottom: a large Next button, and **"I'm not sure, choose for me"**, which keeps the step's default and moves on.
- **The steps.** Each choice is a big radio-card (`role="radiogroup"`), with nothing to type:
  - **when:** start "Today", "Tomorrow" or "In 2 days" (`addDays(today, n)`), then days 1, 2, 3, 4 or 5, with a "More" stepper up to 7.
  - **who:** people with − / + buttons, 1–10, plus "With children" and "With older people" toggles (`aria-pressed`).
  - **pace:** Relaxed, Normal or Busy, each with a one-line description and a picture-style icon.
  - **budget:** Economy, Mid or Premium, each with its meal band: "up to 60,000 so'm a meal", "60,000–150,000", "150,000 and more".
  - **food:** "I eat everything" or "Vegetarian".
- **After `food`:**
  - It saves `prefs`.
  - If there's a layout, it re-arranges in keep-order (`{ prefs, picks, layout }`), so changing the dates or days keeps the visitor's order. Otherwise it arranges in auto mode (`{ prefs, picks }`).
  - It commits, then goes to `/trip`. A failure stays on the step with the error and Retry.
- `events/[id]/plan/page.tsx` becomes `redirect(`/trip/setup/when?pick=event:${id}`)`.

- [ ] **Step 1: Build it.** Run typecheck.
- [ ] **Step 2: Check it in the browser.** Go through all 5 steps by keyboard only; Back on each step keeps the choices made. "Plan my visit" on the festival goes to step 1 with the festival added. 200% text zoom at 375px width doesn't overflow.
- [ ] **Step 3: Commit** with the message "Ask five one-tap questions before arranging".

### Task 8: The plan view

**Files:**

- Create: `apps/web/components/trip/PlanView.tsx`, `DayTabs.tsx`, `StopRow.tsx`, `TravelLeg.tsx`, `CostCard.tsx`
- Modify: `TripScreen.tsx` and the dictionaries

**Interfaces:**

- `PlanView({ trip, names, usdRate, readOnly? })`. When `readOnly`, it hides every edit control; the itinerary page (Task 10) uses this.
- **Summary chip:** "2 days from Dec 5 · 2 people · Mid budget", built with `formatDay`, plus a **Change** link to `/trip/setup/when`.
- **`DayTabs`:** one large tab per day, labelled "Day 1 · Sat" (the weekday from `trip.days[i].date`, in the UI locale), with `role="tablist"`. Every day is rendered; days that aren't selected get `hidden print:block`.
- **`StopRow`** shows:
  - the time in `text-time`
  - a kind icon (sight 🏛, event 🎉, meal 🍽, rest ☕, breakfast ☀)
  - the title in `text-plan-title`
  - the `reason` in `text-plan-body`
  - the cost, as `formatPrice(min, "compact")–max` or "Free" when 0
  - a warning badge for each warning: `closed` → "May be closed then", `hours_unknown` → "Opening hours not known", `late` → "Starts at HH:MM — you may arrive late"
  - when it has a location, a **Directions** link (`directionsUrl`); when it has a phone, a **Call** link (`tel:`). Both are 48px pill buttons.

  Unless `readOnly`, a **"⋯ More"** button opens an inline menu (a disclosure, not a dialog) with:
  - Move up
  - Move down
  - Move to day N (one per other day; disabled when that day has 12 stops)
  - Remove

  A suggested meal with `alternatives.length > 0` also gets a **"Show another place"** button. It calls `swapRestaurant` with `alternatives[0]`.
- **`TravelLeg`** sits between stops when `travelNext` is set: "🚶 8 min walk" or "🚕 12 min by taxi".
- **`CostCard`:**
  - It shows "About X–Y so'm for N people".
  - When `cost.unknownFees` is true, it adds "+ some entry fees unknown".
  - When `usdRate` is set, it adds "≈ $A–B", rounded to $5.
  - When the trip has a hotel, it adds the hotel line.
- **Unplaced:** when `trip.unplaced` isn't empty, a "Couldn't fit" list follows, with names from `names` and a reason per item:
  - `closed` → "Closed on your dates"
  - `no_room` → "No room left in your days"
  - `not_available` → "No restaurant serves it yet"
  - `not_on_dates` → "Not on during your trip"
- **Stale banner:** when `stale` is true, the banner reads "You added places — Update my plan". Updating arranges in auto mode with `picks` and the current `prefs`; Undo is available.
- **Every edit:**
  - It computes the new layout with `edit.ts` and the new picks with `pickOfStop` (on remove).
  - It calls `arrangeTripAction({ prefs, picks, layout })` and commits the result with `applyArrange`.
  - Controls are disabled while pending.
  - On failure, it keeps the old trip and shows the error.
- **Language:** `TripScreen` arranges again in keep-order once, when `trip && tripLocale !== useLocale()`. It must not loop: skip the call while one is pending, and on failure don't retry until the locale changes.
- **Footer:**
  - "Add more places" (link to `/trip/pick`)
  - Share (Task 10)
  - Print (`window.print()`)
  - "Start over", which runs `clear()` with Undo

- [ ] **Step 1: Build it.** Run typecheck.
- [ ] **Step 2: Check it in the browser:**
  - Arrange "Taste of Namangan": 4 dish meals at different restaurants, travel legs between stops, a cost card.
  - Remove a stop, then Undo.
  - Move a stop to day 2.
  - "Show another place" changes the restaurant.
  - Switch uz → ru → en, and the text changes with the order kept.
  - Reload, and the plan is still there.
  - Double-tap "Show another place", and only one change happens.
- [ ] **Step 3: Commit** with the message "Show the plan as a day-by-day timeline".

### Task 9: Pick screen and dish detail

**Files:**

- Create:
  - `apps/web/lib/trip/suggest.ts`, `apps/web/lib/trip/suggest.test.ts`
  - `apps/web/app/(screens)/trip/pick/page.tsx`, `apps/web/components/trip/PickCard.tsx`
  - `apps/web/app/(screens)/dishes/[slug]/page.tsx`
- Modify: the dictionaries

**Interfaces:**

- **`suggest.ts`:**
  - `suggestDishes(dishes: Dish[], trendingSlugs: string[]): Dish[]` puts the trending dishes first, in trending order, up to 4.
  - `suggestSights(sights: {slug; category; location_precise}[], prefs: TripPrefs | null): typeof sights` keeps only precise sights. It puts `park` first when `withKids` is set, and `historical`/`religious` first otherwise, up to 4. Ties are broken by slug.
  - `eventsOnTrip(events, startDate, days)` returns the events that overlap the trip, or not-ended events when there are no `prefs`.
- **The pick page** (server) loads `getDishes`, `getSights`, `getEvents` and `getTrending`, plus `today()`. It renders client tabs: Sights, Dishes and Events, with `role="tablist"` and a 48px height. Each tab shows a "Suggested for you" section first, then "All".
- **`PickCard`** shows a photo (`dishPhoto` / `eventPoster` / none), the name, one line of description and `AddToTripButton`. A dish card also has a "Where to eat it" link to `/dishes/<slug>`.
- **The dish page** (server) calls `getDish`, and `notFound()` when it returns null. It shows the name, description, price and the `AddToTripButton`, then "Where to eat it": up to 5 restaurants.
  - Each restaurant shows its name, address, rating, Directions and Call.
  - An unconfirmed one gets the note "Usually has this dish".
  - With no restaurants: "We don't know where to get it yet."
- **Footer:** a sticky **"Done — N in my trip"** button that goes to `/trip`.

- [ ] **Step 1: Write the failing `suggest.test.ts`:**
  - trending order and the cap of 4
  - withKids puts parks first
  - imprecise sights are dropped
  - ties are broken by slug
  - `eventsOnTrip` keeps an event touching the last trip day
- [ ] **Step 2: Run it and see it fail.** **Step 3: Implement** everything above, plus the strings. **Step 4: Run the tests and typecheck.**
- [ ] **Step 5: Check it in the browser.** Add 2 sights and 1 dish, then use Done. My trip lists them, and Arrange places them.
- [ ] **Step 6: Commit** with the message "Choose sights, dishes and events for the trip".

### Task 10: Share, the shared plan, and print

**Files:**

- Create: `apps/web/components/trip/ShareSheet.tsx`, `apps/web/lib/trip/share.ts`, `apps/web/lib/trip/share.test.ts`
- Modify: `apps/web/app/(screens)/itinerary/[id]/page.tsx`, `apps/web/app/globals.css`, `PlanView.tsx` and the dictionaries

**Interfaces:**

- **`share.ts`:**
  - `shareUrl(origin: string, id: string): string` gives `${origin}/itinerary/${id}`.
  - `telegramUrl(url: string, text: string): string` gives `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`.
- **`ShareSheet`** (client):
  - On Share, it calls `shareTripAction({ prefs, layout, hotel? })` once per layout; cache the id in component state, keyed by `JSON.stringify(layout)`.
  - Then it calls `navigator.share({ title, url })` when it exists. Otherwise it opens an inline panel with **Copy link** (`navigator.clipboard.writeText`, which shows "Link copied") and **Telegram**.
  - On failure, it shows `t.trip.shareFailed`.
- **The itinerary page** (server) loads `getSharedTrip(id)` and `notFound()` when it returns null, plus the names catalogs as in Task 6, `today()` and the USD rate. It renders `PlanView readOnly` and a **"Copy to my trip"** client button. The button:
  - commits `{ prefs: { ...shared.prefs, startDate: copyStart(shared.prefs.startDate, today) }, layout: shared.trip.layout, picks: picksFromLayout(shared.trip.layout, shared.trip.hotel?.slug ?? null) }`
  - re-arranges in keep-order (the dates may have moved)
  - goes to `/trip`, with Undo available
- **Print:** `@media print` in `globals.css` hides the tab bar, every `button`, the stale banner and the toast. It keeps links as text, avoids page breaks inside a stop (`break-inside: avoid`) and starts each day on a new page.

- [ ] **Step 1: Write the failing `share.test.ts`:** `shareUrl` and `telegramUrl` encode `&` and spaces.
- [ ] **Step 2: Run it and see it fail.** **Step 3: Implement** everything above, plus the strings. **Step 4: Run the tests and typecheck.**
- [ ] **Step 5: Check it in the browser:**
  - Share copies a link.
  - Open it in a private window, and it shows read-only in that window's language.
  - "Copy to my trip" works there.
  - An unknown id shows the not-found page.
  - Print preview shows every day without buttons.
- [ ] **Step 6: Commit** with the message "Share and print the trip".

### Task 11: Plan map

**Files:**

- Create: `apps/web/components/trip/PlanMap.tsx`
- Modify: `PlanView.tsx` and the dictionaries

**Interfaces:**

- `PlanMap({ day: TripDay })` (client) reuses `CityMap` from `components/map/CityMap.tsx`:
  - `pins` are the day's stops that have a `location`. Each pin's `id` is `String(index + 1)`.
  - `renderPin` draws a numbered circle (48px touch target) with the stop's title as its accessible label.
  - `landmarks` is `null`, `userPosition` is `null`, `isFindingUser` is `false` and `isSatellite` is `false`. `selectedId` and `onSelect` scroll the matching `StopRow` into view.
- It is loaded with `next/dynamic` (`ssr: false`), the same way `HotelMap` loads `CityMap`; check `components/map/HotelMap.tsx`.
- It's hidden in print. It sits behind a "Show on map" toggle under the day tabs, closed by default, so older visitors aren't faced with a map first.

- [ ] **Step 1: Build it.** Run typecheck.
- [ ] **Step 2: Check it in the browser.** Show the map for day 1: numbered pins match the order, and tapping pin 2 scrolls to stop 2.
- [ ] **Step 3: Commit** with the message "Show each day's stops on a map".

### Task 12: Full verification

- [ ] **Step 1: Run every check** from the repo root: `npm run format && npm run lint && npm run typecheck && npm test && npm run build`. Everything passes.
- [ ] **Step 2: Run the spec's web checks 1–10** with the `run` skill against `npm run dev` (Atlas `MONGODB_URI` for restaurants). Check 10 is the `DEMO_TODAY=2026-06-01` Festival day template.
- [ ] **Step 3: Fix anything found** in a commit named for what it fixes.
