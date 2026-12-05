import assert from "node:assert/strict";
import { test } from "node:test";
import { yandexFor, yandexRoute, yandexSearch } from "./yandex-maps.ts";

test("yandexRoute starts at the visitor and ends at the point, lat first", () => {
  const url = new URL(yandexRoute([71.68, 41.0]));
  assert.equal(url.searchParams.get("rtext"), "~41,71.68");
});

test("yandexSearch searches around Namangan", () => {
  const url = new URL(yandexSearch("Toʻy oshi"));
  assert.equal(url.searchParams.get("text"), "Toʻy oshi");
  assert.equal(url.searchParams.get("ll"), "71.6726,40.9983");
});

test("yandexFor routes to a point, and searches by name without one", () => {
  assert.match(
    yandexFor({ name: "Bobur bogʻi", location: { coordinates: [71.67, 41] } }),
    /rtext=/,
  );
  const url = new URL(yandexFor({ name: "Chust oshi" }));
  assert.equal(url.searchParams.get("text"), "Chust oshi, Namangan");
});
