import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { test } from "node:test";
import { parseSights, type SightSeed } from "../src/sight-data.ts";

const file = await readFile(new URL("../data/sights.json", import.meta.url), "utf8");

const valid: SightSeed = {
  slug: "test-place",
  name: "Test Place",
  description: "A place.",
  translations: {
    uz: { name: "Test joy", description: "Joy." },
    ru: { name: "Тестовое место", description: "Место." },
  },
  category: "park",
  tags: ["park"],
  city: "Namangan",
  district: null,
  region: "Namangan Region",
  address: null,
  location: { type: "Point", coordinates: [71.6683, 41.0007] },
  location_precise: true,
  opening_hours: null,
  entry_fee: null,
  sources: ["https://example.com"],
  status: "active",
  source_type: "web_research",
};

/** The problems parseSights reports for these sights, or none */
function problems(sights: unknown[]) {
  try {
    parseSights(JSON.stringify(sights));
    return [];
  } catch (error) {
    return (error as Error).message.split("\n").slice(1);
  }
}

test("data/sights.json parses and passes every check", () => {
  const sights = parseSights(file);
  assert.ok(sights.length >= 25);
  assert.equal(new Set(sights.map((sight) => sight.slug)).size, sights.length);
  // Every point lies in or near Namangan region, so no coordinates are swapped
  for (const { slug, location } of sights) {
    if (!location) continue;
    const [lng, lat] = location.coordinates;
    assert.ok(lng > 70 && lng < 72.5 && lat > 40.5 && lat < 41.8, slug);
  }
});

test("a valid sight has no problems", () => {
  assert.deepEqual(problems([valid]), []);
});

test("parseSights rejects bad JSON and anything but an array", () => {
  assert.throws(() => parseSights("[{"), SyntaxError);
  assert.throws(() => parseSights("{}"), /expected a JSON array/);
});

test("parseSights reports slugs used twice", () => {
  assert.deepEqual(problems([valid, valid]), ["test-place: slug: used more than once"]);
});

test("parseSights reports every bad field", () => {
  assert.deepEqual(
    problems([
      {
        ...valid,
        slug: "Bad Slug",
        category: "castle",
        tags: ["Two Words"],
        translations: { uz: valid.translations?.uz },
        location: { type: "Point", coordinates: [41.0007, 191] },
        sources: [],
        extra: true,
      },
    ]),
    [
      "Bad Slug: extra: unknown field",
      "Bad Slug: slug: lowercase-hyphenated",
      "Bad Slug: translations.ru.name: required",
      "Bad Slug: translations.ru.description: required",
      "Bad Slug: category: one of park, historical, religious, museum, culture, market, food, sport, archaeological, pilgrimage, wellness, crafts, nature, event, entertainment",
      "Bad Slug: tags: a list of lowercase-hyphenated words",
      "Bad Slug: location: a [lng, lat] Point or null",
      "Bad Slug: sources: at least one URL",
    ],
  );
});

test("parseSights only allows a precise location when there is one", () => {
  assert.deepEqual(problems([{ ...valid, location: null }]), [
    "test-place: location_precise: can't be true without a location",
  ]);
  assert.deepEqual(problems([{ ...valid, location: null, location_precise: false }]), []);
});

const model = {
  path: "models/test-place.glb",
  format: "glb",
  size_bytes: 1000,
  triangles: 12,
  heading_deg: 0,
  scale: 1,
};

test("parseSights accepts an optional 3D model", () => {
  assert.deepEqual(problems([{ ...valid, model3d: model }]), []);
  assert.deepEqual(problems([{ ...valid, model3d: { ...model, heading_deg: 359.5 } }]), []);
});

test("parseSights reports every bad model field", () => {
  assert.deepEqual(
    problems([
      {
        ...valid,
        model3d: {
          path: "https://cdn.example.com/a.glb",
          format: "gltf",
          size_bytes: 0,
          triangles: 1.5,
          heading_deg: 360,
          scale: 0,
          url: "https://cdn.example.com/a.glb",
        },
      },
    ]),
    [
      "test-place: model3d.url: unknown field",
      "test-place: model3d.path: models/<name>.glb",
      'test-place: model3d.format: "glb"',
      "test-place: model3d.size_bytes: a whole number above 0",
      "test-place: model3d.triangles: a whole number above 0",
      "test-place: model3d.heading_deg: from 0 up to 360",
      "test-place: model3d.scale: a number above 0",
    ],
  );
  assert.deepEqual(problems([{ ...valid, model3d: null }]), [
    "test-place: model3d: an object, or left out",
  ]);
});

test("every model in data/sights.json is a file the website serves, with its real size", async () => {
  const withModels = parseSights(file).filter((sight) => sight.model3d);
  assert.ok(withModels.length >= 5);
  for (const { slug, model3d, location } of withModels) {
    // Models are placed on the map by their point, so one without a point would never show
    assert.ok(location, `${slug}: model without a location`);
    const path = new URL(`../../web/public/${model3d?.path}`, import.meta.url);
    const { size } = await stat(path);
    assert.equal(size, model3d?.size_bytes, slug);
  }
});

test("parseSights leaves timestamps to the seed", () => {
  assert.deepEqual(problems([{ ...valid, created_at: "2026-12-05" }]), [
    "test-place: created_at: unknown field",
  ]);
});
