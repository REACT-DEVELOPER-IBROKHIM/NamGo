import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import type { Hotel, HotelList, NearbyHotel } from "@namgo/shared";
import { createApp } from "../src/app.ts";
import { client } from "../src/db.ts";

// Test files run in parallel, so each one needs its own database
const db = client.db("namgo_test_hotels");
const app = createApp(db);

const alpha: Hotel = {
  slug: "alpha",
  name: "Alpha Hotel",
  alt_names: [],
  type: "hotel",
  stars: 3,
  city: "Namangan",
  region: "Namangan Region",
  country: "Uzbekistan",
  address: "1 Test St, Namangan",
  plus_code: null,
  location: { type: "Point", coordinates: [71.6683, 41.0007] },
  contacts: { phone: null, website: null },
  price: {
    currency: "UZS",
    min: 300_000,
    max: 500_000,
    per: "night",
    checked_on: "2026-12-04",
    note: "Lowest/highest nightly rate",
  },
  rating: { google: { score: 4.5, count: 10 }, yandex: null, average: 4.5, total_reviews: 10 },
  amenities: ["Pool", "Free parking"],
  check_in: "14:00",
  check_out: "12:00",
  images: [{ url: "https://example.com/alpha.jpg", source: "google" }],
  links: { google_maps: "https://example.com/alpha", yandex_maps: null },
  sources: ["google"],
  scraped_at: "2026-12-04",
};

// No stars, price or rating. 0.01 degrees (1113 m) north of alpha
const beta: Hotel = {
  ...alpha,
  slug: "beta",
  name: "BETA (Old Town) Hostel",
  type: "hostel",
  stars: null,
  location: { type: "Point", coordinates: [71.6683, 41.0107] },
  price: { ...alpha.price, min: null, max: null, checked_on: null, note: null },
  rating: { google: null, yandex: null, average: null, total_reviews: 0 },
  amenities: [],
};

// About 15 km away
const gamma: Hotel = {
  ...alpha,
  slug: "gamma",
  name: "Bahor Resort",
  alt_names: ["Баҳор"],
  type: "resort",
  stars: 4,
  city: "Chortoq",
  location: { type: "Point", coordinates: [71.82, 41.07] },
  price: { ...alpha.price, min: 600_000, max: 900_000 },
  rating: { google: { score: 4.9, count: 50 }, yandex: null, average: 4.9, total_reviews: 50 },
  amenities: ["Pool"],
};

beforeEach(async () => {
  await db.dropDatabase();
  await db.collection("hotels").createIndex({ location: "2dsphere" });
  // Copies, because insertMany adds _id to the objects it is given
  await db.collection("hotels").insertMany([alpha, beta, gamma].map((hotel) => ({ ...hotel })));
});
after(() => client.close());

async function list(query: string) {
  const res = await app.request(`/hotels?${query}`);
  assert.equal(res.status, 200, query);
  return (await res.json()) as HotelList;
}

async function near(query: string) {
  const res = await app.request(`/hotels/near?${query}`);
  assert.equal(res.status, 200, query);
  return (await res.json()) as NearbyHotel[];
}

const slugs = (hotels: Hotel[]) => hotels.map((hotel) => hotel.slug);

test("GET /hotels returns full hotels, most reviewed first, without database ids", async () => {
  const res = await app.request("/hotels");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "public, max-age=300");
  assert.deepEqual(await res.json(), {
    data: [gamma, alpha, beta],
    meta: { page: 1, limit: 20, total: 3, pages: 1 },
  });
});

test("GET /hotels filters", async () => {
  const cases: [query: string, expected: string[]][] = [
    ["q=ALPHA", ["alpha"]],
    ["q=баҳор", ["gamma"]],
    ["q=(old", ["beta"]],
    ["q=.*", []],
    ["type=hostel,resort", ["beta", "gamma"]],
    ["city=Chortoq", ["gamma"]],
    ["stars=3", ["alpha"]],
    ["min_stars=3", ["alpha", "gamma"]],
    ["min_rating=4.6", ["gamma"]],
    ["has_price=true", ["alpha", "gamma"]],
    ["amenities=Pool", ["alpha", "gamma"]],
    ["amenities=Pool,Free parking", ["alpha"]],
    ["type=hotel,resort&city=Namangan", ["alpha"]],
  ];
  for (const [query, expected] of cases) {
    assert.deepEqual(slugs((await list(query)).data).sort(), expected, query);
  }
});

test("GET /hotels matches hotels whose price range overlaps the requested one", async () => {
  const cases: [query: string, expected: string[]][] = [
    ["price_min=500000", ["alpha", "gamma"]],
    ["price_min=500001", ["gamma"]],
    ["price_max=300000", ["alpha"]],
    ["price_max=299999", []],
    ["price_min=400000&price_max=450000", ["alpha"]],
    ["price_min=510000&price_max=590000", []],
  ];
  for (const [query, expected] of cases) {
    assert.deepEqual(slugs((await list(query)).data).sort(), expected, query);
  }
});

test("GET /hotels sorts missing values last in both directions", async () => {
  const cases: [sort: string, expected: string[]][] = [
    ["price", ["alpha", "gamma", "beta"]],
    ["-price", ["gamma", "alpha", "beta"]],
    ["rating", ["alpha", "gamma", "beta"]],
    ["-rating", ["gamma", "alpha", "beta"]],
    ["reviews", ["beta", "alpha", "gamma"]],
    ["-reviews", ["gamma", "alpha", "beta"]],
    // Ignores case: "Bahor" comes before "BETA"
    ["name", ["alpha", "gamma", "beta"]],
    ["-name", ["beta", "gamma", "alpha"]],
  ];
  for (const [sort, expected] of cases) {
    assert.deepEqual(slugs((await list(`sort=${sort}`)).data), expected, sort);
  }
});

test("GET /hotels pages through results", async () => {
  const second = await list("limit=2&page=2");
  assert.deepEqual(slugs(second.data), ["beta"]);
  assert.deepEqual(second.meta, { page: 2, limit: 2, total: 3, pages: 2 });

  const pastTheEnd = await list("limit=2&page=3");
  assert.deepEqual(pastTheEnd.data, []);
  assert.equal(pastTheEnd.meta.total, 3);

  const noMatch = await list("q=nothing");
  assert.deepEqual(noMatch.meta, { page: 1, limit: 20, total: 0, pages: 0 });
});

test("GET /hotels/near returns hotels within the radius, nearest first", async () => {
  const res = await app.request("/hotels/near?lat=41.0007&lng=71.6683");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "public, max-age=300");
  assert.deepEqual(await res.json(), [
    { ...alpha, distance_m: 0 },
    { ...beta, distance_m: 1113 },
  ]);
});

test("GET /hotels/near filters", async () => {
  const center = "lat=41.0007&lng=71.6683";
  const cases: [query: string, expected: string[]][] = [
    ["radius_km=1", ["alpha"]],
    ["radius_km=50", ["alpha", "beta", "gamma"]],
    ["radius_km=50&type=hostel,resort", ["beta", "gamma"]],
    ["radius_km=50&min_rating=4.6", ["gamma"]],
    ["radius_km=50&limit=2", ["alpha", "beta"]],
  ];
  for (const [query, expected] of cases) {
    assert.deepEqual(slugs(await near(`${center}&${query}`)), expected, query);
  }
});

test("GET /hotels/filters counts the available options", async () => {
  const res = await app.request("/hotels/filters");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "public, max-age=3600");
  assert.deepEqual(await res.json(), {
    types: [
      { value: "hostel", count: 1 },
      { value: "hotel", count: 1 },
      { value: "resort", count: 1 },
    ],
    cities: [
      { value: "Chortoq", count: 1 },
      { value: "Namangan", count: 2 },
    ],
    amenities: [
      { value: "Free parking", count: 1 },
      { value: "Pool", count: 2 },
    ],
    stars: [
      { value: 3, count: 1 },
      { value: 4, count: 1 },
    ],
    price: { min: 300_000, max: 900_000 },
  });
});

test("GET /hotels/filters works with no hotels", async () => {
  await db.collection("hotels").deleteMany({});

  const res = await app.request("/hotels/filters");

  assert.deepEqual(await res.json(), {
    types: [],
    cities: [],
    amenities: [],
    stars: [],
    price: { min: null, max: null },
  });
});

test("GET /hotels/:slug returns one hotel", async () => {
  const res = await app.request("/hotels/gamma");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "public, max-age=300");
  assert.deepEqual(await res.json(), gamma);
});

test("GET /hotels/:slug returns 404 for an unknown slug", async () => {
  const res = await app.request("/hotels/does-not-exist");

  assert.equal(res.status, 404);
  assert.equal(res.headers.get("cache-control"), null);
  assert.deepEqual(await res.json(), { error: "Hotel not found" });
});

test("hotel endpoints reject bad parameters and name the one at fault", async () => {
  const cases: [path: string, param: string][] = [
    ["/hotels?q=", "q"],
    ["/hotels?q=%00", "q"],
    ["/hotels?type=motel", "type"],
    ["/hotels?type=hotel,", "type"],
    ["/hotels?city=", "city"],
    ["/hotels?stars=three", "stars"],
    ["/hotels?stars=3.5", "stars"],
    ["/hotels?min_stars=6", "min_stars"],
    ["/hotels?min_rating=5.1", "min_rating"],
    ["/hotels?min_rating=", "min_rating"],
    ["/hotels?price_min=-1", "price_min"],
    ["/hotels?price_max=1e6", "price_max"],
    ["/hotels?price_min=2&price_max=1", "price_min"],
    ["/hotels?has_price=yes", "has_price"],
    ["/hotels?amenities=Pool,,Gym", "amenities"],
    ["/hotels?sort=stars", "sort"],
    ["/hotels?sort=constructor", "sort"],
    ["/hotels?page=0", "page"],
    ["/hotels?limit=0", "limit"],
    ["/hotels?limit=51", "limit"],
    ["/hotels/near?lng=71", "lat"],
    ["/hotels/near?lat=41", "lng"],
    ["/hotels/near?lat=91&lng=71", "lat"],
    ["/hotels/near?lat=41&lng=181", "lng"],
    ["/hotels/near?lat=41&lng=71&radius_km=51", "radius_km"],
    ["/hotels/near?lat=41&lng=71&limit=51", "limit"],
    ["/hotels/near?lat=41&lng=71&type=motel", "type"],
  ];
  for (const [path, param] of cases) {
    const res = await app.request(path);
    assert.equal(res.status, 400, path);
    const { error } = (await res.json()) as { error: string };
    assert.ok(error.startsWith(`${param} `), `${path}: ${error}`);
  }
});
