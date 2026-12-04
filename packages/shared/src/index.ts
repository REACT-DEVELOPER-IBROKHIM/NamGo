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

/** Languages the app and API serve. Uzbek is Latin script. */
export type Locale = "en" | "uz" | "ru";
