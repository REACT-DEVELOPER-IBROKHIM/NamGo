import assert from "node:assert/strict";
import { test } from "node:test";
import type { Locale, TripLayout, TripPick, TripPrefs, TripStop } from "@namgo/shared";
import { toMinutes } from "../src/opening-hours.ts";
import { arrange } from "../src/planner/arrange.ts";
import type { Catalog } from "../src/planner/catalog.ts";
import { CITY_CENTRE, DEFAULT_VISIT_MINUTES } from "../src/planner/constants.ts";
import { reasons } from "../src/planner/copy.ts";
import { distanceKm, travel } from "../src/planner/geo.ts";
import { dayBlocks } from "../src/planner/timeline.ts";
import { dishes as seedDishes, templates } from "../src/seed-trips.ts";
import {
  catalog,
  dish,
  event,
  everyDay,
  hotel,
  prefs,
  restaurant,
  sight,
} from "./fixtures/trip.ts";

// 0.0089° of latitude north of the centre is about 0.99 km away
const NORTH: [number, number] = [CITY_CENTRE[0], CITY_CENTRE[1] + 0.0089];
const at = (coordinates: [number, number]) => ({ type: "Point" as const, coordinates });

const sights = (...slugs: string[]): TripPick[] => slugs.map((slug) => ({ kind: "sight", slug }));

function plan(c: Catalog, p: TripPrefs, picks: TripPick[], locale: Locale = "en") {
  return arrange(c, { prefs: p, picks }, locale);
}

const visits = (stops: TripStop[]) => stops.filter((s) => s.kind === "sight" || s.kind === "event");

test("travel walks short distances and takes a taxi for longer ones", () => {
  assert.ok(Math.abs(distanceKm(CITY_CENTRE, [71.648, 41.0169]) - 0.98965) < 0.001);
  assert.deepEqual(travel(0.98965, prefs()), { mode: "walk", minutes: 15 });
  assert.deepEqual(travel(0.98965, prefs({ withElders: true })), { mode: "taxi", minutes: 7 });
});

test("visits in a day follow each other with travel in between", () => {
  const c = catalog({ sights: [sight("a"), sight("b", { location: at(NORTH) })] });
  const trip = plan(c, prefs(), sights("a", "b"));

  assert.equal(trip.days.length, 1);
  assert.equal(trip.days[0].date, "2026-12-07");
  const stops = trip.days[0].stops;
  assert.deepEqual(
    stops.map((s) => [s.kind, s.slug, s.start]),
    [
      ["sight", "a", "09:30"],
      ["sight", "b", "10:45"],
    ],
  );
  assert.deepEqual(stops[0].travelNext, { mode: "walk", minutes: 15 });
  assert.equal(stops[1].travelNext, null);
  assert.deepEqual(stops[0].location, CITY_CENTRE);
  assert.equal(stops[0].reason, reasons("en").picked);
  assert.deepEqual(trip.layout, [
    [
      { kind: "sight", slug: "a" },
      { kind: "sight", slug: "b" },
    ],
  ]);
  assert.deepEqual(trip.unplaced, []);
});

test("a sight's free-text hours count as unknown: placed, flagged, default length", () => {
  const mosque = sight("mosque", { opening_hours: "Mon–Fri 09:00–18:00" });
  const trip = plan(catalog({ sights: [mosque] }), prefs(), sights("mosque"));
  const [stop] = trip.days[0].stops;
  assert.equal(stop.slug, "mosque");
  assert.equal(stop.start, "09:30");
  assert.equal(stop.minutes, DEFAULT_VISIT_MINUTES);
  assert.deepEqual(stop.warnings, ["hours_unknown"]);
  assert.deepEqual(trip.unplaced, []);
});

test("a sight whose point is only its town is still placed there", () => {
  const village = sight("village", { location: at(NORTH), location_precise: false });
  const trip = plan(catalog({ sights: [village] }), prefs(), sights("village"));
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.slug, s.location]),
    [["village", NORTH]],
  );
  assert.deepEqual(trip.unplaced, []);
});

test.todo("when sightHours returns real hours: a sight closed on Monday moves to Tuesday");

test("a relaxed pace places at most 3 visits a day", () => {
  const slugs = ["a", "b", "c", "d", "e"];
  const c = catalog({ sights: slugs.map((slug) => sight(slug)) });
  const trip = plan(c, prefs({ pace: "relaxed" }), sights(...slugs));

  assert.equal(visits(trip.days[0].stops).length, 3);
  assert.equal(trip.unplaced.length, 2);
  assert.ok(trip.unplaced.every((u) => u.reason === "no_room"));

  const elders = plan(c, prefs({ pace: "relaxed", withElders: true }), sights(...slugs));
  const rest = elders.days[0].stops.find((s) => s.kind === "rest");
  assert.ok(rest);
  assert.equal(rest.start, "14:00");
  assert.equal(rest.minutes, 90);
  assert.equal(rest.slug, null);
  assert.equal(rest.title, reasons("en").restTitle);
  assert.equal(rest.reason, reasons("en").rest);
  assert.ok(elders.layout[0].some((s) => s.kind === "rest"));
});

test("visits avoid the lunch block", () => {
  const slugs = ["a", "b", "c", "d"];
  const trip = plan(
    catalog({ sights: slugs.map((slug) => sight(slug)) }),
    prefs(),
    sights(...slugs),
  );
  const placed = visits(trip.days[0].stops);
  assert.equal(placed.length, 4);
  for (const stop of placed) {
    const start = toMinutes(stop.start);
    const end = start + stop.minutes;
    assert.ok(end <= toMinutes("12:30") || start >= toMinutes("13:30"), stop.start);
  }
});

test("a fixed event is placed once, on the first day it runs", () => {
  const concert = event("concert", {
    startDate: "2026-12-07",
    endDate: "2026-12-09",
    startTime: "19:00",
    minutes: 90,
  });
  const past = event("past", {
    startDate: "2026-11-01",
    endDate: "2026-11-02",
    startTime: "19:00",
  });
  const c = catalog({ events: [concert, past] });
  const picks: TripPick[] = [
    { kind: "event", slug: "concert" },
    { kind: "event", slug: "past" },
  ];
  const trip = plan(c, prefs({ days: 3 }), picks);

  const all = trip.days.flatMap((d) => d.stops.filter((s) => s.slug === "concert"));
  assert.equal(all.length, 1);
  assert.equal(trip.days[0].stops.find((s) => s.slug === "concert")?.start, "19:00");
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "event", slug: "past" }, reason: "not_on_dates" },
  ]);
});

test("a fixed event that covers the rest block drops the rest that day", () => {
  const talk = event("talk", { startTime: "14:00", minutes: 60 });
  const trip = plan(catalog({ events: [talk] }), prefs({ pace: "relaxed" }), [
    { kind: "event", slug: "talk" },
  ]);
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.kind, s.start]),
    [["event", "14:00"]],
  );
});

test("a meal block that clashes with a fixed event starts when the event ends", () => {
  const evening = { name: "event" as const, start: toMinutes("19:00"), end: toMinutes("20:30") };
  const blocks = dayBlocks(prefs(), false, [evening]);
  assert.deepEqual(
    blocks.map((b) => [b.name, b.start, b.end]),
    [
      ["lunch", toMinutes("12:30"), toMinutes("13:30")],
      ["event", toMinutes("19:00"), toMinutes("20:30")],
      ["dinner", toMinutes("20:30"), toMinutes("21:45")],
    ],
  );
});

test("a festival with no start time is placed once as a flexible visit", () => {
  const festival = event("festival", {
    category: "festival",
    startDate: "2026-12-07",
    endDate: "2026-12-09",
  });
  const trip = plan(catalog({ events: [festival] }), prefs({ days: 3 }), [
    { kind: "event", slug: "festival" },
  ]);
  const stops = trip.days.flatMap((d) => d.stops.filter((s) => s.slug === "festival"));
  assert.equal(stops.length, 1);
  assert.equal(stops[0].kind, "event");
  assert.equal(stops[0].reason, reasons("en").festival);
  assert.equal(stops[0].minutes, 120);
});

test("the same pick sent twice is placed once", () => {
  const trip = plan(catalog({ sights: [sight("a")] }), prefs(), sights("a", "a"));
  assert.equal(trip.days[0].stops.length, 1);
  assert.deepEqual(trip.unplaced, []);
});

test("a pick missing from the catalog is not available", () => {
  const trip = plan(catalog(), prefs(), sights("gone"));
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "sight", slug: "gone" }, reason: "not_available" },
  ]);
});

test("places less than a minute apart show no travel", () => {
  const c = catalog({ sights: [sight("a"), sight("b"), sight("c", { location: at(NORTH) })] });
  const stops = plan(c, prefs(), sights("a", "b", "c")).days[0].stops;
  assert.deepEqual(
    stops.map((s) => [s.slug, s.travelNext]),
    [
      ["a", null],
      ["b", { mode: "walk", minutes: 15 }],
      ["c", null],
    ],
  );
});

test("a place with no location has no travel to or from it", () => {
  const show = event("show", { location: null });
  const c = catalog({ sights: [sight("a")], events: [show] });
  const trip = plan(c, prefs(), [
    { kind: "event", slug: "show" },
    { kind: "sight", slug: "a" },
  ]);
  const stops = trip.days[0].stops;
  assert.deepEqual(
    stops.map((s) => s.slug),
    ["a", "show"],
  );
  assert.equal(stops[1].location, null);
  assert.equal(stops[0].travelNext, null);
  assert.equal(stops[1].travelNext, null);
});

test("the same input always gives the same plan", () => {
  const c = catalog({
    sights: [
      sight("a"),
      sight("b", { location: at(NORTH) }),
      sight("c", { location: at([71.66, 41.0]) }),
      sight("d", { location: at([71.63, 41.02]), opening_hours: null }),
      sight("e", { location: null }),
    ],
    events: [event("fest", { category: "festival" })],
  });
  const picks: TripPick[] = [...sights("e", "d", "c", "b", "a"), { kind: "event", slug: "fest" }];
  const p = prefs({ days: 2 });
  assert.deepEqual(plan(c, p, picks), plan(c, p, picks));
  const placed = plan(c, p, picks).days.flatMap((d) => d.stops);
  assert.deepEqual(placed.find((s) => s.slug === "d")?.warnings, ["hours_unknown"]);
});

test("reasons follow the language", () => {
  const c = catalog({ sights: [sight("a")] });
  const en = plan(c, prefs(), sights("a"), "en");
  const ru = plan(c, prefs(), sights("a"), "ru");
  assert.notEqual(en.days[0].stops[0].reason, ru.days[0].stops[0].reason);
  assert.deepEqual(en.layout, ru.layout);
  for (const key of ["picked", "festival", "rest", "restTitle"] as const) {
    assert.notEqual(reasons("en")[key], reasons("ru")[key], key);
    assert.notEqual(reasons("en")[key], reasons("uz")[key], key);
  }
});

test("untimed events respect the pace cap and spill to the next day they run", () => {
  const slugs = ["e1", "e2", "e3", "e4", "e5"];
  const events = slugs.map((slug) =>
    event(slug, { startDate: "2026-12-07", endDate: "2026-12-09", minutes: 60 }),
  );
  const trip = plan(
    catalog({ events }),
    prefs({ days: 3 }),
    slugs.map((slug) => ({ kind: "event", slug })),
  );
  assert.deepEqual(
    trip.days.map((d) => visits(d.stops).map((s) => s.slug)),
    [["e1", "e2", "e3", "e4"], ["e5"], []],
  );
  assert.deepEqual(trip.unplaced, []);
});

test("an untimed event with no room on any day it runs has no room", () => {
  const slugs = ["e1", "e2", "e3", "e4", "e5"];
  const events = slugs.map((slug) => event(slug, { endDate: "2026-12-07", minutes: 60 }));
  const trip = plan(
    catalog({ events }),
    prefs({ days: 2 }),
    slugs.map((slug) => ({ kind: "event", slug })),
  );
  assert.equal(visits(trip.days[0].stops).length, 4);
  assert.deepEqual(trip.unplaced, [{ pick: { kind: "event", slug: "e5" }, reason: "no_room" }]);
});

test("visits leave travel time to and from a located fixed event", () => {
  // About 9 km north: a taxi at 25 km/h takes 22 minutes, plus 5 = 27
  const far = event("far", {
    location: at([CITY_CENTRE[0], CITY_CENTRE[1] + 0.081]),
    startTime: "10:30",
    minutes: 30,
  });
  const c = catalog({ sights: [sight("a"), sight("b")], events: [far] });
  const trip = plan(c, prefs({ pace: "busy" }), [
    ...sights("a", "b"),
    { kind: "event", slug: "far" },
  ]);
  const stops = trip.days[0].stops;
  // a ends 10:00 and needs 27 minutes to reach the event by 10:30; b starts 27 minutes after 11:00
  assert.deepEqual(
    stops.map((s) => [s.slug, s.start]),
    [
      ["a", "09:00"],
      ["far", "10:30"],
      ["b", "11:27"],
    ],
  );
  assert.deepEqual(stops[0].travelNext, { mode: "taxi", minutes: 27 });
  assert.deepEqual(stops[1].travelNext, { mode: "taxi", minutes: 27 });
});

test("the reviewer's probe: no visit sits closer to a far event than the taxi ride", () => {
  const far = event("far", {
    location: at([CITY_CENTRE[0], CITY_CENTRE[1] + 0.081]),
    startTime: "10:30",
    minutes: 60,
  });
  const c = catalog({ sights: [sight("a"), sight("b")], events: [far] });
  const trip = plan(c, prefs(), [...sights("a", "b"), { kind: "event", slug: "far" }]);
  // 09:30 would end at 10:30 with no time to ride there; 11:57 would run into lunch
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.slug, s.start]),
    [
      ["far", "10:30"],
      ["a", "13:30"],
      ["b", "14:30"],
    ],
  );
});

test("lunch is dropped when an event pushes it into dinner", () => {
  const long = { name: "event" as const, start: toMinutes("12:00"), end: toMinutes("18:45") };
  assert.deepEqual(
    dayBlocks(prefs(), false, [long]).map((b) => [b.name, b.start, b.end]),
    [
      ["event", toMinutes("12:00"), toMinutes("18:45")],
      ["dinner", toMinutes("18:45"), toMinutes("20:00")],
    ],
  );
});

test("travel to the next place skips a rest stop", () => {
  // The event is fixed after the rest block, so rest sits between the two places
  const talk = event("talk", { location: at(NORTH), startTime: "15:30", minutes: 60 });
  const trip = plan(
    catalog({ sights: [sight("w1")], events: [talk] }),
    prefs({ withElders: true }),
    [...sights("w1"), { kind: "event", slug: "talk" }],
  );
  const stops = trip.days[0].stops;
  assert.deepEqual(
    stops.map((s) => [s.kind, s.start]),
    [
      ["sight", "09:30"],
      ["rest", "14:00"],
      ["event", "15:30"],
    ],
  );
  // Rest ends at 15:30 where the visitor is, and the 7-minute ride makes them late for the talk
  assert.deepEqual(stops[2].warnings, ["late"]);
  assert.deepEqual(stops[0].travelNext, { mode: "taxi", minutes: 7 });
  assert.equal(stops[1].travelNext, null);
});

test("fixed events at the same time come out the same whatever the pick order", () => {
  const c = catalog({
    events: [event("x", { startTime: "15:00" }), event("y", { startTime: "15:00" })],
  });
  const xy: TripPick[] = [
    { kind: "event", slug: "x" },
    { kind: "event", slug: "y" },
  ];
  const forward = plan(c, prefs(), xy);
  assert.deepEqual(plan(c, prefs(), [...xy].reverse()), forward);
  assert.deepEqual(
    forward.days[0].stops.map((s) => s.slug),
    ["x", "y"],
  );
});

const meals = (stops: TripStop[]) => stops.filter((s) => s.kind === "meal");
const mealOf = (stops: TripStop[], meal: "breakfast" | "lunch" | "dinner") =>
  stops.find((s) => s.kind === "meal" && s.meal === meal);
const priced = (min: number | null, max: number | null) => ({
  currency: "UZS" as const,
  per: "person" as const,
  min,
  max,
  label: null,
  source: null,
});

test("a picked dish goes to the nearest open restaurant that serves it", () => {
  const plov = dish("plov", { meal: ["lunch"], served_by_cuisine: ["Uzbek"] });
  const near = restaurant("near", {
    cuisines: ["uzbek"],
    opening_hours: everyDay({ open: "00:00", close: "24:00" }),
  });
  const far = restaurant("far", { location: at([CITY_CENTRE[0] + 0.05, CITY_CENTRE[1]]) });
  const turk = restaurant("turk", { cuisines: ["Turkish"] });
  const c = catalog({ dishes: [plov], restaurants: [far, turk, near] });
  const trip = plan(c, prefs(), [{ kind: "dish", slug: "plov" }]);

  const lunch = mealOf(trip.days[0].stops, "lunch");
  assert.ok(lunch);
  assert.equal(lunch.slug, "near");
  assert.equal(lunch.at, "restaurant");
  assert.deepEqual(lunch.dish, { slug: "plov", name: "Dish plov" });
  assert.equal(lunch.start, "12:30");
  assert.equal(lunch.minutes, 60);
  assert.equal(lunch.suggested, false);
  // near only matches on cuisine, so the reason says it is a guess
  assert.equal(lunch.reason, "Uzbek cuisine — usually has Dish plov");
  assert.deepEqual(lunch.location, CITY_CENTRE);
  assert.deepEqual(trip.layout[0], [
    { kind: "meal", meal: "lunch", at: "restaurant", slug: "near", dish: "plov" },
  ]);
  assert.deepEqual(trip.unplaced, []);
});

test("picked dishes go to different restaurants while unused ones are open", () => {
  const taste = templates.find((t) => t.slug === "taste-of-namangan");
  assert.ok(taste);
  const c = catalog({
    dishes: seedDishes.map(({ translations, ...d }) => d),
    // Five Uzbek places 0.84 km apart going east, so r0 is always the nearest
    restaurants: [0, 1, 2, 3, 4].map((i) =>
      restaurant(`r${i}`, { location: at([CITY_CENTRE[0] + i * 0.01, CITY_CENTRE[1]]) }),
    ),
  });
  const trip = plan(c, prefs({ days: 2 }), taste.picks);
  const served = trip.days.flatMap((d) => meals(d.stops).filter((s) => s.dish));
  assert.equal(served.length, 4);
  assert.equal(new Set(served.map((s) => s.slug)).size, 4);

  // With one serving place, every dish still goes there
  const one = catalog({ dishes: [...c.dishes.values()], restaurants: [restaurant("only")] });
  const alone = plan(one, prefs({ days: 2 }), taste.picks);
  const all = alone.days.flatMap((d) => meals(d.stops).filter((s) => s.dish));
  assert.deepEqual(
    all.map((s) => s.slug),
    ["only", "only", "only", "only"],
  );
});

test("a dish says Serves only where it is known to be served, in every language", () => {
  const plov = dish("plov", { meal: ["lunch", "dinner"], served_at: ["known"] });
  const somsa = dish("somsa", { meal: ["lunch", "dinner"], served_by_cuisine: ["Uzbek"] });
  const c = catalog({
    dishes: [plov, somsa],
    restaurants: [restaurant("known"), restaurant("guess", { cuisines: ["uzbek", "Turkish"] })],
  });
  const picks: TripPick[] = [
    { kind: "dish", slug: "plov" },
    { kind: "dish", slug: "somsa" },
  ];
  for (const locale of ["en", "uz", "ru"] as const) {
    const trip = plan(c, prefs(), picks, locale);
    const copy = reasons(locale);
    assert.deepEqual(
      meals(trip.days[0].stops).map((s) => [s.slug, s.reason]),
      [
        ["known", copy.serves("Dish plov")],
        ["guess", copy.usuallyHas("Dish somsa", "Uzbek")],
      ],
      locale,
    );
    // The layout sent back gives the same reasons
    const again = arrange(c, { prefs: prefs(), picks, layout: trip.layout }, locale);
    assert.deepEqual(again.days, trip.days, locale);
  }
  // Common cuisines read naturally in every language; others keep the data's name
  assert.equal(reasons("uz").usuallyHas("Osh", "Uzbek"), "Oʻzbek oshxonasi — odatda Osh boʻladi");
  assert.equal(reasons("ru").usuallyHas("Плов", "uzbek"), "Узбекская кухня — обычно есть Плов");
  assert.equal(reasons("ru").usuallyHas("Плов", "Fusion"), "Кухня: Fusion — обычно есть Плов");
});

test("sumalak, a spring dish, is not available on a planned trip", () => {
  const c = catalog({
    dishes: seedDishes.map(({ translations, ...d }) => d),
    restaurants: [restaurant("uzbek")],
  });
  const trip = plan(c, prefs(), [{ kind: "dish", slug: "sumalak" }]);
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "dish", slug: "sumalak" }, reason: "not_available" },
  ]);
});

test("a dish with no restaurant is not available and the plan still comes back", () => {
  const plov = dish("plov", { served_by_cuisine: ["Uzbek"] });
  const trip = plan(catalog({ dishes: [plov], restaurants: [] }), prefs(), [
    { kind: "dish", slug: "plov" },
  ]);
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "dish", slug: "plov" }, reason: "not_available" },
  ]);
  assert.deepEqual(meals(trip.days[0].stops), []);
});

test("a dish goes to a later slot when the first has no open place, and is closed with none", () => {
  const lagman = dish("lagman", { meal: ["lunch", "dinner"], served_at: ["late"] });
  const late = restaurant("late", { opening_hours: everyDay({ open: "17:00", close: "23:00" }) });
  const early = dish("early", { meal: ["dinner"], served_at: ["day"] });
  const day = restaurant("day", { opening_hours: everyDay({ open: "09:00", close: "17:00" }) });
  const c = catalog({ dishes: [lagman, early], restaurants: [late, day] });
  // early is tried first, while dinner is still free, so it is closed rather than out of room
  const trip = plan(c, prefs(), [
    { kind: "dish", slug: "early" },
    { kind: "dish", slug: "lagman" },
  ]);
  assert.equal(mealOf(trip.days[0].stops, "dinner")?.slug, "late");
  assert.deepEqual(trip.unplaced, [{ pick: { kind: "dish", slug: "early" }, reason: "closed" }]);
});

test("dishes beyond the free slots have no room", () => {
  const dishes = ["d1", "d2", "d3"].map((slug) =>
    dish(slug, { meal: ["lunch", "dinner"], served_by_cuisine: ["Uzbek"] }),
  );
  const trip = plan(
    catalog({ dishes, restaurants: [restaurant("r")] }),
    prefs(),
    dishes.map((d) => ({ kind: "dish", slug: d.slug })),
  );
  assert.deepEqual(
    meals(trip.days[0].stops).map((s) => [s.meal, s.dish?.slug]),
    [
      ["lunch", "d1"],
      ["dinner", "d2"],
    ],
  );
  assert.deepEqual(trip.unplaced, [{ pick: { kind: "dish", slug: "d3" }, reason: "no_room" }]);
});

// Sights have no structured hours yet, so closed days are tested with restaurants, which do
test("a picked restaurant closed on the first day moves to a day it is open", () => {
  const m = restaurant("m", {
    opening_hours: { ...everyDay({ open: "08:00", close: "23:00" }), mon: null },
  });
  const c = catalog({ restaurants: [m] });
  const pick: TripPick[] = [{ kind: "restaurant", slug: "m" }];

  const twoDays = plan(c, prefs({ days: 2 }), pick);
  assert.deepEqual(meals(twoDays.days[0].stops), []);
  assert.deepEqual(
    meals(twoDays.days[1].stops).map((s) => [s.meal, s.slug]),
    [["lunch", "m"]],
  );
  assert.equal(twoDays.days[1].date, "2026-12-08");

  const oneDay = plan(c, prefs(), pick);
  assert.deepEqual(oneDay.unplaced, [{ pick: pick[0], reason: "closed" }]);
});

test("a meal that would run past closing time is not placed", () => {
  // Lunch runs 12:30–13:30, past the 13:00 close, and dinner is after it
  const brief = restaurant("brief", { opening_hours: everyDay({ open: "12:00", close: "13:00" }) });
  const trip = plan(catalog({ restaurants: [brief] }), prefs(), [
    { kind: "restaurant", slug: "brief" },
  ]);
  assert.deepEqual(meals(trip.days[0].stops), []);
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "restaurant", slug: "brief" }, reason: "closed" },
  ]);
});

test("a picked restaurant takes the first slot it is open for", () => {
  const evening = restaurant("evening", {
    opening_hours: everyDay({ open: "17:00", close: "23:00" }),
  });
  const shut = restaurant("shut", { opening_hours: everyDay(null) });
  const trip = plan(catalog({ restaurants: [evening, shut] }), prefs({ budget: "premium" }), [
    { kind: "restaurant", slug: "evening" },
    { kind: "restaurant", slug: "shut" },
  ]);
  const dinner = mealOf(trip.days[0].stops, "dinner");
  assert.equal(dinner?.slug, "evening");
  assert.equal(dinner?.reason, reasons("en").picked);
  assert.equal(dinner?.suggested, false);
  assert.equal(mealOf(trip.days[0].stops, "lunch"), undefined);
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "restaurant", slug: "shut" }, reason: "closed" },
  ]);
});

test("empty meals get a suggestion within the budget", () => {
  const cheap = restaurant("cheap", { price: priced(30_000, 50_000) });
  const posh = restaurant("posh", { price: priced(200_000, 250_000) });
  const c = catalog({ restaurants: [cheap, posh] });

  const economy = plan(c, prefs({ budget: "economy" }), []);
  const lunch = mealOf(economy.days[0].stops, "lunch");
  assert.ok(lunch);
  assert.equal(lunch.slug, "cheap");
  assert.equal(lunch.suggested, true);
  assert.equal(lunch.reason, reasons("en").suggested(null));
  assert.ok(!lunch.alternatives.includes("posh"));
  assert.deepEqual(economy.layout[0][0], {
    kind: "meal",
    meal: "lunch",
    at: "restaurant",
    slug: "cheap",
    suggested: true,
  });

  const premium = plan(c, prefs({ budget: "premium" }), []);
  assert.equal(mealOf(premium.days[0].stops, "lunch")?.slug, "posh");
});

test("a price range that only touches the budget band is left out", () => {
  const edge = restaurant("edge", { price: priced(60_000, 80_000) });
  const unpriced = restaurant("unpriced", { price: priced(10_000, null) });
  const trip = plan(catalog({ restaurants: [edge, unpriced] }), prefs({ budget: "economy" }), []);
  assert.deepEqual(meals(trip.days[0].stops), []);
});

test("suggestions rank near places first, then by rating, then by slug", () => {
  const rating = (average: number | null) => ({
    google: null,
    yandex: null,
    average,
    total_reviews: 0,
  });
  const far = at([CITY_CENTRE[0] + 0.05, CITY_CENTRE[1]]);
  const c = catalog({
    restaurants: [
      restaurant("far-best", { location: far, rating: rating(5) }),
      restaurant("b-unrated", { rating: rating(null) }),
      restaurant("a-good", { rating: rating(4.2) }),
      restaurant("c-good", { rating: rating(4.2) }),
      restaurant("best", { rating: rating(4.8) }),
    ],
  });
  const trip = plan(c, prefs({ budget: "economy" }), []);
  const lunch = mealOf(trip.days[0].stops, "lunch");
  assert.equal(lunch?.slug, "best");
  assert.equal(lunch?.reason, reasons("en").suggested(4.8));
  // a-good is the dinner stop, so Swap leaves it out
  assert.equal(mealOf(trip.days[0].stops, "dinner")?.slug, "a-good");
  assert.deepEqual(lunch?.alternatives, ["c-good", "b-unrated", "far-best"]);
});

test("a restaurant closed in the evening is never the dinner stop", () => {
  // The picked noon place fills lunch, so day is still unused when dinner is suggested
  const noon = restaurant("noon", { opening_hours: everyDay({ open: "12:00", close: "14:00" }) });
  const day = restaurant("day", { opening_hours: everyDay({ open: "09:00", close: "17:00" }) });
  const trip = plan(catalog({ restaurants: [noon, day] }), prefs({ budget: "economy" }), [
    { kind: "restaurant", slug: "noon" },
  ]);
  assert.equal(mealOf(trip.days[0].stops, "lunch")?.slug, "noon");
  assert.equal(mealOf(trip.days[0].stops, "dinner"), undefined);
});

test("a suggested meal never repeats a restaurant", () => {
  const slugs = ["r1", "r2", "r3", "r4", "r5"];
  const c = catalog({ restaurants: slugs.map((slug) => restaurant(slug)) });
  const trip = plan(c, prefs({ budget: "economy", days: 2 }), []);
  const used = trip.days.flatMap((d) => meals(d.stops).map((s) => s.slug));
  assert.equal(used.length, 4);
  assert.equal(new Set(used).size, used.length);
});

test("a meal pushed back by a fixed event starts when the event ends", () => {
  const talk = event("talk", { startTime: "12:00", minutes: 90 });
  const trip = plan(
    catalog({ events: [talk], restaurants: [restaurant("r")] }),
    prefs({ budget: "economy" }),
    [{ kind: "event", slug: "talk" }],
  );
  const stops = trip.days[0].stops;
  assert.deepEqual(
    stops.map((s) => [s.kind, s.start]),
    [
      ["event", "12:00"],
      ["meal", "13:30"],
    ],
  );
  // Both are at the same point, so there is no travel to show
  assert.equal(stops[0].travelNext, null);
});

test("breakfast is at the hotel only when one is picked", () => {
  const h = hotel("inn", { location: at(NORTH) });
  const c = catalog({ hotel: h });
  const withHotel = plan(c, prefs(), [{ kind: "hotel", slug: "inn" }]);
  const breakfast = mealOf(withHotel.days[0].stops, "breakfast");
  assert.ok(breakfast);
  assert.equal(breakfast.start, "08:30");
  assert.equal(breakfast.minutes, 45);
  assert.equal(breakfast.at, "hotel");
  assert.equal(breakfast.slug, "inn");
  assert.equal(breakfast.title, reasons("en").breakfastTitle);
  assert.equal(breakfast.reason, reasons("en").breakfast);
  assert.equal(breakfast.cost, null);
  assert.deepEqual(breakfast.location, NORTH);
  assert.deepEqual(withHotel.hotel, { slug: "inn", name: "Hotel inn" });

  const without = plan(c, prefs(), []);
  assert.equal(mealOf(without.days[0].stops, "breakfast"), undefined);
});

test("the trip cost adds sights and meals for the whole party", () => {
  const entry = sight("museum", { entry_fee: "Free" });
  const c = catalog({ sights: [entry], restaurants: [restaurant("r")] });
  const p = prefs({ people: 2, budget: "economy" });
  const trip = plan(c, p, sights("museum"));

  const stops = trip.days[0].stops;
  assert.deepEqual(stops.find((s) => s.slug === "museum")?.cost, { min: 0, max: 0 });
  assert.deepEqual(mealOf(stops, "lunch")?.cost, { min: 80_000, max: 110_000 });
  assert.equal(mealOf(stops, "dinner"), undefined);
  assert.deepEqual(trip.cost, { currency: "UZS", min: 80_000, max: 110_000, unknownFees: false });

  const paid = sight("museum", { entry_fee: "10 000 so'm" });
  const unknown = plan(
    catalog({ sights: [paid], restaurants: [restaurant("r")] }),
    p,
    sights("museum"),
  );
  assert.equal(unknown.days[0].stops.find((s) => s.slug === "museum")?.cost, null);
  assert.equal(unknown.cost.unknownFees, true);
});

test("an entry fee that says free, in any language, costs nothing", () => {
  for (const fee of ["Free", " free ", "Bepul", "Бесплатно"]) {
    const trip = plan(catalog({ sights: [sight("a", { entry_fee: fee })] }), prefs(), sights("a"));
    assert.deepEqual(trip.days[0].stops[0].cost, { min: 0, max: 0 }, fee);
    assert.deepEqual(trip.cost, { currency: "UZS", min: 0, max: 0, unknownFees: false }, fee);
  }
});

test("any other entry fee, or none, is unknown", () => {
  for (const fee of ["10 000 so'm", null]) {
    const trip = plan(catalog({ sights: [sight("a", { entry_fee: fee })] }), prefs(), sights("a"));
    assert.equal(trip.days[0].stops[0].cost, null, String(fee));
    assert.equal(trip.cost.unknownFees, true, String(fee));
  }
});

test("a meal with only a top price costs that price for both ends", () => {
  const under = restaurant("under", { price: priced(null, 50_000) });
  const trip = plan(catalog({ restaurants: [under] }), prefs({ budget: "economy" }), [
    { kind: "restaurant", slug: "under" },
  ]);
  assert.deepEqual(mealOf(trip.days[0].stops, "lunch")?.cost, { min: 100_000, max: 100_000 });
});

test("a picked restaurant with no price leaves the fees unknown", () => {
  const mystery = restaurant("mystery", { price: priced(null, null) });
  const trip = plan(catalog({ restaurants: [mystery] }), prefs(), [
    { kind: "restaurant", slug: "mystery" },
  ]);
  assert.equal(mealOf(trip.days[0].stops, "lunch")?.cost, null);
  assert.equal(trip.cost.unknownFees, true);
});

test("the hotel costs its nights for every two people", () => {
  const c = catalog({
    hotel: hotel("inn", { price: { ...hotel("inn").price, min: 300_000, max: 500_000 } }),
  });
  const trip = plan(c, prefs({ days: 3, people: 3 }), [{ kind: "hotel", slug: "inn" }]);
  assert.deepEqual(trip.cost, {
    currency: "UZS",
    min: 300_000 * 2 * 2,
    max: 500_000 * 2 * 2,
    unknownFees: false,
  });

  const unpriced = hotel("inn", { price: { ...hotel("inn").price, min: null, max: null } });
  const unknown = plan(catalog({ hotel: unpriced }), prefs({ days: 3 }), [
    { kind: "hotel", slug: "inn" },
  ]);
  assert.equal(unknown.cost.unknownFees, true);
});

test("a restaurant with unknown hours counts as open and is flagged", () => {
  const unknown = restaurant("unknown", { opening_hours: null });
  const trip = plan(catalog({ restaurants: [unknown] }), prefs(), [
    { kind: "restaurant", slug: "unknown" },
  ]);
  assert.deepEqual(mealOf(trip.days[0].stops, "lunch")?.warnings, ["hours_unknown"]);
});

function replan(
  c: Catalog,
  p: TripPrefs,
  layout: TripLayout,
  picks: TripPick[] = [],
  locale: Locale = "en",
) {
  return arrange(c, { prefs: p, picks, layout }, locale);
}

test("a saved layout keeps the visitor's order", () => {
  const c = catalog({ sights: [sight("a"), sight("b", { location: at(NORTH) })] });
  const auto = plan(c, prefs(), sights("a", "b"));
  assert.deepEqual(
    auto.days[0].stops.map((s) => s.slug),
    ["a", "b"],
  );

  const layout: TripLayout = [
    [
      { kind: "sight", slug: "b" },
      { kind: "sight", slug: "a" },
    ],
  ];
  const trip = replan(c, prefs(), layout, sights("a", "b"));
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.slug, s.start]),
    [
      ["b", "09:30"],
      ["a", "10:45"],
    ],
  );
  assert.deepEqual(trip.days[0].stops[0].travelNext, { mode: "walk", minutes: 15 });
  assert.deepEqual(trip.layout, layout);
  assert.deepEqual(trip.unplaced, []);
});

test("a saved layout never moves a closed stop", () => {
  const m = restaurant("m", {
    opening_hours: { ...everyDay({ open: "08:00", close: "23:00" }), mon: null },
  });
  const trip = replan(catalog({ restaurants: [m] }), prefs({ days: 2 }), [
    [{ kind: "meal", meal: "lunch", at: "restaurant", slug: "m" }],
  ]);
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.slug, s.warnings]),
    [["m", ["closed"]]],
  );
  assert.deepEqual(trip.days[1].stops, []);
  assert.deepEqual(trip.unplaced, []);
});

test("a saved lunch starts no earlier than its block", () => {
  const c = catalog({ sights: [sight("a")], restaurants: [restaurant("near")] });
  const trip = replan(c, prefs(), [
    [
      { kind: "sight", slug: "a" },
      { kind: "meal", meal: "lunch", at: "restaurant", slug: "near" },
    ],
  ]);
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.slug, s.start, s.minutes]),
    [
      ["a", "09:30", 60],
      ["near", "12:30", 60],
    ],
  );
  assert.equal(trip.days[0].stops[1].reason, reasons("en").picked);
});

test("an old layout naming deleted places keeps the rest of the plan", () => {
  const c = catalog({ sights: [sight("a")] });
  const trip = replan(c, prefs(), [
    [
      { kind: "sight", slug: "gone" },
      { kind: "sight", slug: "a" },
    ],
  ]);
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "sight", slug: "gone" }, reason: "not_available" },
  ]);
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.slug, s.start]),
    [["a", "09:30"]],
  );
});

test("a saved layout drops missing events, restaurants, dishes and old hotels", () => {
  const c = catalog({ restaurants: [restaurant("r")], hotel: hotel("inn") });
  const trip = replan(c, prefs(), [
    [
      { kind: "meal", meal: "breakfast", at: "hotel", slug: "old-inn" },
      { kind: "event", slug: "gone-show" },
      { kind: "meal", meal: "lunch", at: "restaurant", slug: "r", dish: "gone-dish" },
      { kind: "meal", meal: "dinner", at: "restaurant", slug: "gone-place" },
    ],
  ]);
  const lunch = mealOf(trip.days[0].stops, "lunch");
  assert.equal(trip.days[0].stops.length, 1);
  assert.equal(lunch?.dish, null);
  assert.deepEqual(trip.layout, [[{ kind: "meal", meal: "lunch", at: "restaurant", slug: "r" }]]);
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "hotel", slug: "old-inn" }, reason: "not_available" },
    { pick: { kind: "event", slug: "gone-show" }, reason: "not_available" },
    { pick: { kind: "dish", slug: "gone-dish" }, reason: "not_available" },
    { pick: { kind: "restaurant", slug: "gone-place" }, reason: "not_available" },
  ]);
});

test("a saved layout follows the language without changing", () => {
  const c = catalog({ sights: [sight("a")] });
  const layout: TripLayout = [[{ kind: "sight", slug: "a" }]];
  const en = replan(c, prefs(), layout, [], "en");
  const ru = replan(c, prefs(), layout, [], "ru");
  assert.deepEqual(en.layout, layout);
  assert.deepEqual(ru.layout, layout);
  assert.notEqual(en.days[0].stops[0].reason, ru.days[0].stops[0].reason);
  assert.equal(ru.days[0].stops[0].reason, reasons("ru").picked);
});

test("an auto plan's layout comes back unchanged", () => {
  const plov = dish("plov", { meal: ["lunch"], served_at: ["near"] });
  const c = catalog({
    sights: [
      sight("a"),
      sight("b", { location: at(NORTH) }),
      sight("c", { location: at([71.66, 41.0]) }),
    ],
    events: [event("talk", { startTime: "16:00", minutes: 60 })],
    dishes: [plov],
    restaurants: [restaurant("near"), restaurant("r2"), restaurant("r3"), restaurant("r4")],
    hotel: hotel("inn", { location: at(NORTH) }),
  });
  const p = prefs({ days: 2, withElders: true, budget: "economy" });
  const picks: TripPick[] = [
    ...sights("a", "b", "c"),
    { kind: "event", slug: "talk" },
    { kind: "dish", slug: "plov" },
    { kind: "hotel", slug: "inn" },
  ];
  const auto = plan(c, p, picks);
  const again = arrange(c, { prefs: p, picks, layout: auto.layout }, "en");
  assert.deepEqual(again.layout, auto.layout);
  assert.deepEqual(again.hotel, auto.hotel);
  assert.ok(auto.layout.flat().some((s) => s.kind === "rest"));
  assert.ok(auto.layout.flat().some((s) => s.kind === "meal" && s.suggested));
  assert.ok(auto.layout.flat().some((s) => s.kind === "meal" && s.dish === "plov"));
});

/** The reviewer's probe catalog: five spread-out sights, a far restaurant, a 19:00 concert */
function roundTripCatalog() {
  const fee = priced(70_000, 120_000);
  return catalog({
    sights: [
      sight("a", { location: at([71.66, 41.0]) }),
      sight("b", { location: at([71.62, 41.02]) }),
      sight("c", { location: at([71.7, 40.99]) }),
      sight("d", { location: at([71.6, 40.98]), entry_fee: "Free" }),
      sight("e", { location: at([71.68, 41.03]) }),
    ],
    restaurants: [
      restaurant("r1", { location: at([71.75, 41.05]), price: fee }),
      restaurant("r2", { location: at([71.58, 40.96]), price: fee }),
      restaurant("r3", { location: at([71.64, 41.01]), price: priced(null, 50_000) }),
      // About 11 km east of the centre: a long taxi ride to and from lunch
      restaurant("far", { location: at([71.78, 41.008]), price: fee }),
    ],
    dishes: [dish("plov", { served_by_cuisine: ["Uzbek"], meal: ["lunch", "dinner"] })],
    hotel: hotel("h", { location: at([71.65, 41.0]) }),
    events: [event("concert", { startTime: "19:00", minutes: 90 })],
  });
}

test("an auto plan is timed exactly as its own layout is when sent back", () => {
  const c = roundTripCatalog();
  const all: TripPick[] = [
    ...sights("a", "b", "c", "d", "e"),
    { kind: "dish", slug: "plov" },
    { kind: "hotel", slug: "h" },
    { kind: "event", slug: "concert" },
  ];
  const cases: [TripPrefs, TripPick[]][] = [
    [prefs({ days: 2 }), all],
    [prefs({ days: 2, pace: "relaxed", withElders: true }), all],
    [prefs({ days: 1, pace: "busy" }), all],
    [prefs({ days: 1, pace: "relaxed" }), all],
    [prefs({ days: 1 }), [...sights("a", "d"), { kind: "restaurant", slug: "far" }]],
    [prefs({ days: 2, budget: "economy" }), [...all, { kind: "restaurant", slug: "far" }]],
  ];
  for (const [p, picks] of cases) {
    const auto = plan(c, p, picks);
    const again = arrange(c, { prefs: p, picks, layout: auto.layout }, "en");
    const label = `${p.pace} ${p.days} days`;
    assert.deepEqual(auto.days, again.days, label);
    assert.deepEqual(auto.cost, again.cost, label);

    for (const day of auto.days) {
      // Nothing starts before the visitor can get there from the place before
      const located = day.stops.filter((s) => s.kind !== "rest");
      for (let i = 1; i < located.length; i++) {
        const before = located[i - 1];
        const ride = before.travelNext?.minutes ?? 0;
        const next = located[i];
        if (next.warnings.includes("late")) continue;
        assert.ok(
          toMinutes(next.start) >= toMinutes(before.start) + before.minutes + ride,
          `${label} ${day.date}: ${next.slug} at ${next.start} after ${before.slug}`,
        );
      }
    }
  }
});

test("with a hotel, the first visit still waits for the pace to start", () => {
  const c = roundTripCatalog();
  const trip = plan(c, prefs({ pace: "relaxed" }), [...sights("a"), { kind: "hotel", slug: "h" }]);
  const [breakfast, first] = trip.days[0].stops;
  assert.equal(breakfast.start, "08:30");
  // Breakfast ends 09:15, the relaxed day starts at 10:00, then the ride from the hotel
  const ride = breakfast.travelNext?.minutes ?? 0;
  assert.equal(toMinutes(first.start), toMinutes("10:00") + ride);
  const again = replan(c, prefs({ pace: "relaxed" }), trip.layout, [{ kind: "hotel", slug: "h" }]);
  assert.equal(again.days[0].stops[1].start, first.start);
});

test("a saved layout is cut or padded to the trip's days, and ignores picks but the hotel", () => {
  const c = catalog({ sights: [sight("a"), sight("b")] });
  const layout: TripLayout = [[{ kind: "sight", slug: "a" }], [{ kind: "sight", slug: "b" }]];

  const one = replan(c, prefs({ days: 1 }), layout, sights("b"));
  assert.deepEqual(one.layout, [[{ kind: "sight", slug: "a" }]]);
  assert.equal(one.days.length, 1);
  assert.deepEqual(one.unplaced, [{ pick: { kind: "sight", slug: "b" }, reason: "no_room" }]);

  const three = replan(c, prefs({ days: 3 }), layout);
  assert.deepEqual(three.layout, [...layout, []]);
  assert.deepEqual(
    three.days.map((d) => d.date),
    ["2026-12-07", "2026-12-08", "2026-12-09"],
  );
});

test("every stop on a day cut from the trip has no room, but hotel breakfast and rest", () => {
  const c = catalog({
    sights: [sight("a"), sight("b")],
    events: [event("show")],
    restaurants: [restaurant("r"), restaurant("s")],
    dishes: [dish("plov", { served_at: ["r"] })],
    hotel: hotel("inn"),
  });
  const layout: TripLayout = [
    [{ kind: "sight", slug: "a" }],
    [
      { kind: "meal", meal: "breakfast", at: "hotel", slug: "inn" },
      { kind: "sight", slug: "b" },
      { kind: "meal", meal: "lunch", at: "restaurant", slug: "r", dish: "plov" },
      { kind: "rest" },
      { kind: "event", slug: "show" },
      { kind: "meal", meal: "dinner", at: "restaurant", slug: "s" },
    ],
  ];
  const trip = replan(c, prefs({ days: 1 }), layout, [{ kind: "hotel", slug: "inn" }]);
  assert.deepEqual(trip.layout, [[{ kind: "sight", slug: "a" }]]);
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "sight", slug: "b" }, reason: "no_room" },
    { pick: { kind: "dish", slug: "plov" }, reason: "no_room" },
    { pick: { kind: "event", slug: "show" }, reason: "no_room" },
    { pick: { kind: "restaurant", slug: "s" }, reason: "no_room" },
  ]);
});

test("a saved day times events, meals and rest from their blocks", () => {
  const h = hotel("inn");
  const c = catalog({
    sights: [sight("a")],
    events: [event("talk", { startTime: "15:00", minutes: 60 }), event("walk", { minutes: 30 })],
    restaurants: [restaurant("r", { price: priced(30_000, 50_000) })],
    hotel: h,
  });
  const trip = replan(
    c,
    prefs(),
    [
      [
        { kind: "meal", meal: "breakfast", at: "hotel", slug: "inn" },
        { kind: "event", slug: "walk" },
        { kind: "rest" },
        { kind: "event", slug: "talk" },
        { kind: "sight", slug: "a" },
      ],
    ],
    [{ kind: "hotel", slug: "inn" }],
  );
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.kind, s.start, s.minutes]),
    [
      ["meal", "08:30", 45],
      // Breakfast ends 09:15, but the normal day starts at 09:30
      ["event", "09:30", 30],
      ["rest", "14:00", 90],
      // The talk keeps its 15:00 start even though rest runs to 15:30, and is flagged late
      ["event", "15:00", 60],
      ["sight", "16:00", 60],
    ],
  );
  assert.deepEqual(trip.days[0].stops[3].warnings, ["late"]);
  const [breakfast, , rest] = trip.days[0].stops;
  assert.equal(breakfast.reason, reasons("en").breakfast);
  assert.equal(rest.title, reasons("en").restTitle);
  // Travel runs past the rest stop to the next place
  assert.equal(trip.days[0].stops[1].travelNext, null);
  assert.deepEqual(trip.hotel, { slug: "inn", name: "Hotel inn" });
});

test("a saved fixed-time event keeps its time and is flagged late when the day runs over", () => {
  const slugs = ["a", "b", "c", "d", "e", "f"];
  const c = catalog({
    sights: slugs.map((slug, i) => sight(slug, { location: at([71.6 + i * 0.02, 41.0]) })),
    events: [event("concert", { startTime: "19:00", minutes: 90 })],
  });
  // Nine sights in a row run well past 19:00
  const late = replan(c, prefs({ pace: "relaxed" }), [
    [
      ...[...slugs, "a", "b", "c"].map((slug) => ({ kind: "sight" as const, slug })),
      { kind: "event", slug: "concert" },
    ],
  ]);
  const concert = late.days[0].stops.at(-1);
  assert.equal(concert?.slug, "concert");
  assert.equal(concert?.start, "19:00");
  assert.deepEqual(concert?.warnings, ["late"]);

  const onTime = replan(c, prefs(), [
    [
      { kind: "sight", slug: "a" },
      { kind: "event", slug: "concert" },
    ],
  ]);
  assert.deepEqual(
    onTime.days[0].stops.map((s) => [s.slug, s.start, s.warnings]),
    [
      ["a", "09:30", ["hours_unknown"]],
      ["concert", "19:00", []],
    ],
  );
});

test("a saved suggested meal gets fresh alternatives and costs its price", () => {
  const c = catalog({
    restaurants: [
      restaurant("chosen", { price: priced(30_000, 50_000) }),
      restaurant("picked", { price: priced(30_000, 50_000) }),
      restaurant("other", { price: priced(30_000, 50_000) }),
      restaurant("posh", { price: priced(200_000, 250_000) }),
      restaurant("late", {
        price: priced(30_000, 50_000),
        opening_hours: everyDay({ open: "17:00", close: "23:00" }),
      }),
      restaurant("shut", {
        price: priced(30_000, 50_000),
        opening_hours: everyDay({ open: "09:00", close: "11:00" }),
      }),
    ],
  });
  const trip = replan(c, prefs({ budget: "economy" }), [
    [
      { kind: "meal", meal: "lunch", at: "restaurant", slug: "chosen", suggested: true },
      { kind: "meal", meal: "dinner", at: "restaurant", slug: "picked" },
      { kind: "meal", meal: "dinner", at: "restaurant", slug: "shut" },
    ],
  ]);
  const [lunch, dinner, shut] = trip.days[0].stops;
  assert.equal(lunch.suggested, true);
  assert.equal(lunch.reason, reasons("en").suggested(null));
  assert.deepEqual(lunch.alternatives, ["other"]);
  assert.equal(dinner.suggested, false);
  assert.deepEqual(dinner.alternatives, []);
  assert.deepEqual(shut.warnings, ["closed"]);
  assert.equal(shut.start, "19:45");
  assert.deepEqual(lunch.cost, { min: 60_000, max: 100_000 });
  assert.deepEqual(trip.cost, { currency: "UZS", min: 180_000, max: 300_000, unknownFees: false });
});

test("a saved event off its dates is closed, and unknown sight hours are flagged", () => {
  const c = catalog({
    sights: [sight("open-air", { opening_hours: null })],
    events: [event("over", { startDate: "2026-11-01", endDate: "2026-11-02" })],
  });
  const trip = replan(c, prefs(), [
    [
      { kind: "event", slug: "over" },
      { kind: "sight", slug: "open-air" },
    ],
  ]);
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.slug, s.start, s.warnings]),
    [
      ["over", "09:30", ["closed"]],
      ["open-air", "11:30", ["hours_unknown"]],
    ],
  );
  assert.deepEqual(trip.unplaced, []);
});

test("an event that is the day's first stop is never late", () => {
  const talk = event("talk", { startTime: "09:00", minutes: 60 });
  const trip = replan(catalog({ events: [talk] }), prefs({ pace: "relaxed" }), [
    [{ kind: "event", slug: "talk" }],
  ]);
  const stop = trip.days[0].stops[0];
  assert.equal(stop.slug, "talk");
  assert.equal(stop.start, "09:00");
  assert.ok(!stop.warnings.includes("late"));
});

test("a suggested meal on a cut day isn't reported as a pick", () => {
  const c = catalog({ restaurants: [restaurant("r1")] });
  const trip = replan(c, prefs({ days: 1 }), [
    [],
    [{ kind: "meal", meal: "lunch", at: "restaurant", slug: "r1", suggested: true }],
  ]);
  assert.ok(!trip.unplaced.some((u) => u.pick.slug === "r1"));
});
