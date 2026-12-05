import assert from "node:assert/strict";
import { test } from "node:test";
import type { Hotel } from "@namgo/shared";
import { hotelBadges, topRatedSlugs } from "./hotels.ts";

const hotel = (slug: string, average: number | null, total_reviews: number) =>
  ({ slug, rating: { google: null, yandex: null, average, total_reviews } }) as Hotel;

test("topRatedSlugs ranks by rating, then by reviews", () => {
  const hotels = [
    hotel("a", 4.2, 100),
    hotel("b", 4.8, 30),
    hotel("c", 4.8, 300),
    hotel("d", 4.5, 50),
  ];
  assert.deepEqual(topRatedSlugs(hotels, 3), ["c", "b", "d"]);
});

test("topRatedSlugs drops a hotel without the badge and moves no other one up", () => {
  const hotels = [hotel("leore-hotel", 5, 50), hotel("b", 4.9, 100), hotel("c", 4.8, 100)];
  assert.deepEqual(topRatedSlugs(hotels, 2), ["b"]);
});

test("topRatedSlugs leaves out hotels with too few reviews or no rating", () => {
  const hotels = [hotel("few", 5, 3), hotel("none", null, 0), hotel("ok", 4, 25)];
  assert.deepEqual(topRatedSlugs(hotels), ["ok"]);
});

test("hotelBadges marks the team's picks apart from the top rated", () => {
  const hotels = [hotel("top", 4.9, 100), hotel("oydin-plaza-hotel", 4.5, 600)];
  assert.deepEqual(hotelBadges(hotels, false), { top: "topRated", "oydin-plaza-hotel": "pick" });
  assert.deepEqual(hotelBadges(hotels, true), { top: "accredited", "oydin-plaza-hotel": "pick" });
});
