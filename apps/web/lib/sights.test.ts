import assert from "node:assert/strict";
import { test } from "node:test";
import type { SightFeature, SightModel3d } from "@namgo/shared";
import { directionsUrl, withModels } from "./sights.ts";

const model: SightModel3d = {
  url: "/models/test.glb",
  format: "glb",
  size_bytes: 1000,
  triangles: 100,
  heading_deg: 0,
  scale: 1,
};

const sight = (slug: string, model3d: SightModel3d | null): SightFeature => ({
  type: "Feature",
  id: slug,
  geometry: { type: "Point", coordinates: [71.6683, 41.0007] },
  properties: {
    slug,
    title: slug,
    name: { en: slug, uz: slug, ru: slug },
    category: "historical",
    district: null,
    model3d,
  },
});

test("withModels keeps only the sights with a 3D model", () => {
  const madrasah = sight("madrasah", model);
  assert.deepEqual(withModels([madrasah, sight("bazaar", null)]), [madrasah]);
});

test("withModels is null without models, so the map stays flat", () => {
  assert.equal(withModels([sight("bazaar", null)]), null);
  assert.equal(withModels([]), null);
  assert.equal(withModels(null), null);
});

test("directionsUrl puts the latitude first", () => {
  assert.equal(
    directionsUrl([71.6683, 41.0007]),
    "https://www.google.com/maps/dir/?api=1&destination=41.0007,71.6683",
  );
});
