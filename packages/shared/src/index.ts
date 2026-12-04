export type Place = {
  slug: string;
  name: string;
  description: string;
};

export type EventCategory = "festival" | "concert" | "exhibition" | "sport" | "food" | "other";

// "demo" marks fictional seed data so it is never mistaken for real facts
export type DataSource = "verified" | "demo";

export type CityEvent = {
  slug: string;
  title: string;
  category: EventCategory;
  isFeatured: boolean;
  edition?: number;
  /** ISO date (YYYY-MM-DD), inclusive */
  startDate: string;
  /** ISO date (YYYY-MM-DD), inclusive */
  endDate: string;
  venueName: string;
  description: string;
  source: DataSource;
};

export type TrendingItem = {
  slug: string;
  dish: string;
  placeName: string;
  label: string;
  /** Display order, ascending */
  rank: number;
  source: DataSource;
};

export type HotelType =
  | "hotel"
  | "hostel"
  | "resort"
  | "bed_and_breakfast"
  | "serviced_accommodation"
  | "apartment_hotel";

export type HotelRating = { score: number; count: number };

export type Hotel = {
  slug: string;
  name: string;
  /** Other spellings, including Cyrillic */
  alt_names: string[];
  type: HotelType;
  /** Official class. Most hotels have none */
  stars: number | null;
  city: string;
  region: string;
  country: string;
  address: string;
  plus_code: string | null;
  /** GeoJSON order: [lng, lat] */
  location: { type: "Point"; coordinates: [number, number] };
  contacts: { phone: string | null; website: string | null };
  price: {
    currency: "UZS";
    min: number | null;
    max: number | null;
    per: "night";
    /** ISO date (YYYY-MM-DD) */
    checked_on: string | null;
    /** Says what the price means. Show it next to the price */
    note: string | null;
  };
  rating: {
    google: HotelRating | null;
    yandex: HotelRating | null;
    /** Weighted by review count */
    average: number | null;
    total_reviews: number;
  };
  amenities: string[];
  /** HH:MM */
  check_in: string | null;
  /** HH:MM */
  check_out: string | null;
  images: { url: string; source: "google" | "yandex" }[];
  links: { google_maps: string; yandex_maps: string | null };
  sources: ("google" | "yandex")[];
  /** ISO date (YYYY-MM-DD) */
  scraped_at: string;
};

export type HotelList = {
  data: Hotel[];
  meta: { page: number; limit: number; total: number; pages: number };
};

export type NearbyHotel = Hotel & { distance_m: number };

export type FilterOption<T = string> = { value: T; count: number };

export type HotelFilters = {
  types: FilterOption<HotelType>[];
  cities: FilterOption[];
  amenities: FilterOption[];
  stars: FilterOption<number>[];
  price: { min: number | null; max: number | null };
};

/** Languages the app and API serve. Uzbek is Latin script. */
export type Locale = "en" | "uz" | "ru";
