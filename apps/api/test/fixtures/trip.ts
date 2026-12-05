import type {
  CityEvent,
  DayHours,
  Dish,
  Hotel,
  OpeningHours,
  RestaurantSummary,
  Sight,
  TripPrefs,
} from "@namgo/shared";
import type { Catalog } from "../../src/planner/catalog.ts";
import { CITY_CENTRE } from "../../src/planner/constants.ts";

/** The same hours every day of the week */
export function everyDay(hours: DayHours | null): OpeningHours {
  return { mon: hours, tue: hours, wed: hours, thu: hours, fri: hours, sat: hours, sun: hours };
}

const point = (coordinates: [number, number]) => ({ type: "Point" as const, coordinates });

export function prefs(overrides: Partial<TripPrefs> = {}): TripPrefs {
  return {
    startDate: "2026-12-07", // a Monday
    days: 1,
    people: 2,
    withKids: false,
    withElders: false,
    pace: "normal",
    budget: "mid",
    vegetarian: false,
    interests: [],
    ...overrides,
  };
}

/** A sight as the sights API returns it: free-text hours and entry fee, ISO timestamps */
export function sight(slug: string, overrides: Partial<Sight> = {}): Sight {
  return {
    slug,
    name: `Sight ${slug}`,
    description: "",
    category: "historical",
    tags: [],
    city: "Namangan",
    district: "Namangan city",
    region: "Namangan Region",
    address: null,
    location: point(CITY_CENTRE),
    location_precise: true,
    opening_hours: null,
    entry_fee: null,
    sources: [],
    status: "active",
    source_type: "web_research",
    created_at: "2026-12-05T10:00:00.000Z",
    updated_at: "2026-12-05T10:00:00.000Z",
    ...overrides,
  };
}

export function event(slug: string, overrides: Partial<CityEvent> = {}): CityEvent {
  return {
    slug,
    title: `Event ${slug}`,
    category: "other",
    isFeatured: false,
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    venueName: "Babur Park",
    description: "",
    location: point(CITY_CENTRE),
    source: "demo",
    ...overrides,
  };
}

export function restaurant(
  slug: string,
  overrides: Partial<RestaurantSummary> = {},
): RestaurantSummary {
  return {
    slug,
    name: `Restaurant ${slug}`,
    type: "restaurant",
    cuisines: ["Uzbek"],
    city: "Namangan",
    region: "Namangan Region",
    country: "Uzbekistan",
    address: "",
    plus_code: null,
    location: point(CITY_CENTRE),
    location_precise: true,
    contacts: { phone: null, website: null, menu: null },
    price: { currency: "UZS", per: "person", min: 40_000, max: 55_000, label: null, source: null },
    services: ["dine_in"],
    opening_hours: everyDay({ open: "08:00", close: "23:00" }),
    rating: { google: null, yandex: null, average: null, total_reviews: 0 },
    images: [],
    sources: ["google"],
    scraped_at: "2026-12-01",
    ...overrides,
  };
}

export function dish(slug: string, overrides: Partial<Dish> = {}): Dish {
  return {
    slug,
    name: `Dish ${slug}`,
    description: "",
    meal: ["lunch"],
    vegetarian: false,
    price: null,
    served_at: [],
    served_by_cuisine: [],
    source: "demo",
    ...overrides,
  };
}

export function hotel(slug: string, overrides: Partial<Hotel> = {}): Hotel {
  return {
    slug,
    name: `Hotel ${slug}`,
    alt_names: [],
    type: "hotel",
    stars: null,
    city: "Namangan",
    region: "Namangan Region",
    country: "Uzbekistan",
    address: "",
    plus_code: null,
    location: point(CITY_CENTRE),
    contacts: { phone: null, website: null },
    price: {
      currency: "UZS",
      min: 300_000,
      max: 500_000,
      per: "night",
      checked_on: null,
      note: null,
    },
    rating: { google: null, yandex: null, average: null, total_reviews: 0 },
    amenities: [],
    check_in: null,
    check_out: null,
    images: [],
    links: { google_maps: "", yandex_maps: null },
    sources: ["google"],
    scraped_at: "2026-12-01",
    ...overrides,
  };
}

type CatalogParts = {
  sights: Sight[];
  events: CityEvent[];
  dishes: Dish[];
  restaurants: RestaurantSummary[];
  hotel: Hotel | null;
};

export function catalog(parts: Partial<CatalogParts> = {}): Catalog {
  const bySlug = <T extends { slug: string }>(items: T[] = []) =>
    new Map(items.map((item) => [item.slug, item]));
  return {
    sights: bySlug(parts.sights),
    events: bySlug(parts.events),
    dishes: bySlug(parts.dishes),
    restaurants: parts.restaurants ?? [],
    hotel: parts.hotel ?? null,
  };
}
