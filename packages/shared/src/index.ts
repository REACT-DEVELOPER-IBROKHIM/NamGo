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
  location?: { type: "Point"; coordinates: [number, number] } | null;
  /** HH:MM; without it the event is a flexible visit */
  startTime?: string;
  minutes?: number;
  /** The event this one is part of, e.g. a concert inside the flower festival */
  parentSlug?: string;
  source: DataSource;
};

/** A place people are visiting right now, for Home's second trending row */
export type TrendingPlace = {
  slug: string;
  name: string;
  /** Where it is, e.g. "City centre" */
  area: string;
  label: string;
  /** Display order, ascending */
  rank: number;
  source: DataSource;
  /** GeoJSON order: [lng, lat]. Older API data may not have it */
  location?: { type: "Point"; coordinates: [number, number] };
};

/** Somewhere worth going besides the festival, for Home's "Also in the city" list */
export type CitySpot = {
  slug: string;
  name: string;
  /** What it is, e.g. "Ancient city" */
  kind: string;
  /** Where it is, e.g. "Chust" */
  area: string;
  /** Display order, ascending */
  rank: number;
  source: DataSource;
  /** GeoJSON order: [lng, lat]. Without it, maps search by name */
  location?: { type: "Point"; coordinates: [number, number] };
};

/** One session in an event's program: a performance, parade or workshop at a set time and place */
export type ProgramItem = {
  /** Unique and URL-safe */
  slug: string;
  eventSlug: string;
  /** The recurring act this session belongs to, e.g. "folk-ensemble". The web app keys its photos by it */
  act: string;
  /** ISO date (YYYY-MM-DD) */
  date: string;
  /** Local time in Asia/Tashkent, HH:MM */
  startTime: string;
  /** Local time in Asia/Tashkent, HH:MM */
  endTime: string;
  title: string;
  /** Who performs or leads it. null when nobody is billed */
  performer: string | null;
  /** The place, as a maps search would find it, e.g. "Babur Park" */
  venueName: string;
  /** Where inside the venue, e.g. "Main stage". null when it's the whole venue */
  stage: string | null;
  description: string;
  /** Headliners, shown bigger than the rest */
  isHighlight: boolean;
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

export type RestaurantType = "restaurant" | "cafe" | "fast_food" | "canteen" | "tea_house";

export type RestaurantService = "dine_in" | "takeaway" | "delivery";

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/**
 * Local time in Asia/Tashkent, HH:MM. close may be "24:00" (until midnight) or earlier
 * than open, which means the place closes after midnight. Open 24 hours is 00:00 to 24:00.
 */
export type DayHours = { open: string; close: string };

/** null for a day means closed that day */
export type OpeningHours = Record<Weekday, DayHours | null>;

export type Restaurant = {
  /** Unique and URL-safe */
  slug: string;
  name: string;
  /** Other spellings, including Cyrillic */
  alt_names: string[];
  type: RestaurantType;
  /** The source's own category, free text */
  category: string;
  /** e.g. "Uzbek", "Turkish". May be empty */
  cuisines: string[];
  city: string;
  region: string;
  country: string;
  /** Mixes Latin and Cyrillic */
  address: string;
  plus_code: string | null;
  /** GeoJSON order: [lng, lat] */
  location: { type: "Point"; coordinates: [number, number] };
  /** false when the pin is only the city-centre fallback point */
  location_precise: boolean;
  contacts: { phone: string | null; website: string | null; menu: string | null };
  /** Typical spend per person, not per dish */
  price: {
    currency: "UZS";
    per: "person";
    /** null with max set means "under max" */
    min: number | null;
    max: number | null;
    /** Ready to display, e.g. "200,000–250,000 UZS" or "Under 50,000 UZS" */
    label: string | null;
    source: "google" | "yandex" | null;
  };
  /** Empty when unknown */
  services: RestaurantService[];
  /** null when unknown */
  opening_hours: OpeningHours | null;
  rating: {
    google: HotelRating | null;
    yandex: HotelRating | null;
    /** Weighted by review count */
    average: number | null;
    total_reviews: number;
  };
  images: { url: string; source: "google" | "yandex" }[];
  links: { google_maps: string; yandex_maps: string | null };
  sources: ("google" | "yandex")[];
  /** ISO date (YYYY-MM-DD) */
  scraped_at: string;
};

/** What the list and nearby search return for each restaurant */
export type RestaurantSummary = Omit<Restaurant, "alt_names" | "links" | "category">;

export type RestaurantList = {
  data: RestaurantSummary[];
  meta: { page: number; limit: number; total: number; pages: number };
};

export type NearbyRestaurant = RestaurantSummary & { distance_m: number };

/** open_now is null when the opening hours are unknown */
export type RestaurantDetail = Restaurant & { open_now: boolean | null };

export type RestaurantFilters = {
  types: FilterOption<RestaurantType>[];
  cuisines: FilterOption[];
  services: FilterOption<RestaurantService>[];
  cities: FilterOption[];
  /** Range of price.max, the most a person typically spends */
  price: { min: number | null; max: number | null };
};

/** Languages the app and API serve. Uzbek is Latin script. */
export type Locale = "en" | "uz" | "ru";

/** A usual price range in so'm, e.g. a taxi fare or a product at the bazaar */
export type PriceCard = {
  kind: "price";
  title: string;
  min: number;
  max: number;
  /** What one price buys: "per seat", "per kg" */
  unit: string;
  tips: string[];
  source: DataSource;
};

export type Contact = { name: string; phone: string; note?: string };

export type ContactsCard = { kind: "contacts"; title: string; contacts: Contact[] };

export type AssistantCard = PriceCard | ContactsCard;

/** One answer from the Guide assistant. Structured so the chat never renders raw model text */
export type AssistantReply = {
  text: string;
  card?: AssistantCard;
  /** Follow-up questions shown as tappable chips */
  suggestions?: string[];
};

/** One earlier chat turn, sent with a new message so the guide remembers the conversation */
export type GuideTurn = { role: "user" | "guide"; text: string };

/** Body of POST /assistant. history is oldest first and leaves out the new message */
export type AssistantRequest = {
  /** May be empty when an attachment is sent */
  message: string;
  history?: GuideTurn[];
  attachment?: GuideAttachment;
};

/** A photo or PDF sent with one message, as base64 without a data: prefix */
export type GuideAttachment =
  | { kind: "image"; mediaType: "image/jpeg"; data: string }
  | { kind: "pdf"; mediaType: "application/pdf"; data: string; name: string };

export type Meal = "breakfast" | "lunch" | "dinner";
export type Money = { currency: "UZS"; min: number; max: number };

export type Dish = {
  slug: string; // same slug as the trending item, e.g. "wedding-plov"
  name: string;
  description: string;
  meal: Meal[];
  vegetarian: boolean;
  /** One portion; null when no source gives one */
  price: Money | null;
  /** Restaurant slugs where the dish is known to be served */
  served_at: string[];
  /** Fallback: any restaurant whose cuisines include one of these (case-insensitive) */
  served_by_cuisine: string[];
  source: DataSource;
};
/** `confirmed` is true for places on the dish's `served_at` list, false for cuisine matches */
export type DishRestaurant = RestaurantSummary & { confirmed: boolean };
export type DishDetail = Dish & { restaurants: DishRestaurant[] };

export type SightCategory =
  | "park"
  | "historical"
  | "religious"
  | "museum"
  | "culture"
  | "market"
  | "food"
  | "sport"
  | "archaeological"
  | "pilgrimage"
  | "wellness"
  | "crafts"
  | "nature"
  | "event"
  | "entertainment";

/**
 * A sightseeing place in Namangan city or region, gathered by web research. Fields no source
 * states are null. Name and description come back in the language the request asked for.
 */
export type Sight = {
  /** Unique and URL-safe */
  slug: string;
  name: string;
  description: string;
  category: SightCategory;
  /** Lowercase, hyphenated */
  tags: string[];
  /** The town or village it is in, e.g. "Namangan", "Chust". null for a place outside any */
  city: string | null;
  /** District (tuman), or "Namangan city" for places in the city */
  district: string | null;
  region: string;
  address: string | null;
  /** GeoJSON order: [lng, lat]. null when no source gives a point */
  location: { type: "Point"; coordinates: [number, number] } | null;
  /** true only when the point is the place itself; false when it is the town or village it is in */
  location_precise: boolean;
  /** Free text as the source gives it, e.g. "Mon–Fri 09:00–18:00" */
  opening_hours: string | null;
  /** Free text, e.g. "Free" */
  entry_fee: string | null;
  /** Web pages the facts come from */
  sources: string[];
  status: "active";
  /** user_input: added by hand, e.g. from a photo, before any source was found */
  source_type: "web_research" | "user_input";
  /** Left out when the sight has no 3D model. Older API versions never send it */
  model3d?: SightModel3d;
  /** ISO date-times */
  created_at: string;
  updated_at: string;
};

/**
 * A stylized 3D model of a sight, for the map and the preview: glTF binary in real metres,
 * +Y up, the facade toward +Z.
 */
export type SightModel3d = {
  /** Absolute, or root-relative ("/models/x.glb") when the website serves the files itself */
  url: string;
  format: "glb";
  size_bytes: number;
  triangles: number;
  /**
   * Degrees the model turns clockwise, seen from above. At 0 the facade faces south,
   * at 90 west, at 180 north and at 270 east
   */
  heading_deg: number;
  /** Multiplies the size, which is already in metres */
  scale: number;
};

/** One sight with a location, as a GeoJSON point */
export type SightFeature = {
  type: "Feature";
  /** The slug */
  id: string;
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: {
    slug: string;
    /** The name in the requested language */
    title: string;
    /** The name in every language, English where there is no translation */
    name: Record<Locale, string>;
    category: SightCategory;
    district: string | null;
    model3d: SightModel3d | null;
  };
};

/** What GET /sights/map returns: a GeoJSON FeatureCollection of the sights that have a location */
export type SightMap = { type: "FeatureCollection"; features: SightFeature[] };

/** What GET /sights/:slug returns */
export type SightDetail = { data: Sight; meta: { lang: Locale } };

/** What GET /sights returns. List items leave out sources */
export type SightList = {
  data: Omit<Sight, "sources">[];
  meta: { page: number; limit: number; total: number; pages: number; lang: Locale };
};

export type NearbySight = Omit<Sight, "sources"> & { distance_m: number };

/** What GET /sights/near returns, nearest first */
export type NearbySightList = {
  data: NearbySight[];
  meta: { lat: number; lng: number; radius: number; count: number; lang: Locale };
};

/** What GET /sights/categories returns: every category, including those with no places */
export type SightCategoryList = {
  data: FilterOption<SightCategory>[];
  meta: { total: number };
};

/** An ATM in Namangan city. Points come from OpenStreetMap */
export type Atm = {
  /** Unique and URL-safe */
  slug: string;
  /** The bank or payment network that runs it, as its brand is written, e.g. "Ipak Yo'li Bank" */
  bank: string;
  /** GeoJSON order: [lng, lat] */
  location: { type: "Point"; coordinates: [number, number] };
  /** Open 24 hours is 00:00 to 24:00 every day. null when no source gives the hours */
  opening_hours: OpeningHours | null;
  /** The bank's helpline, as written, e.g. "+998 78 140 69 00". null when unknown */
  phone: string | null;
  /** The OpenStreetMap page of the point */
  source: string;
};

/** What GET /atms returns: every ATM, sorted by bank */
export type AtmList = { data: Atm[]; meta: { total: number } };

export type TripPickKind = "sight" | "event" | "dish" | "restaurant" | "hotel";
export type TripPick = { kind: TripPickKind; slug: string };
export type TripPace = "relaxed" | "normal" | "busy";
export type TripBudget = "economy" | "mid" | "premium";
export type TripInterest = "food" | "history" | "festival" | "nature" | "shopping" | "photos";
export type TripPrefs = {
  startDate: string; // YYYY-MM-DD
  days: number; // 1–7
  people: number; // 1–10
  withKids: boolean;
  withElders: boolean;
  pace: TripPace;
  budget: TripBudget;
  vegetarian: boolean;
  interests: TripInterest[];
};

/** The trip without any text: what the phone and share links store */
export type LayoutStop =
  | { kind: "sight" | "event"; slug: string }
  | {
      kind: "meal";
      meal: Meal;
      at: "restaurant" | "hotel";
      slug: string;
      dish?: string;
      suggested?: boolean;
    }
  | { kind: "rest" };
export type TripLayout = LayoutStop[][]; // one array per day

/**
 * - `closed`: the place is closed for some of the stop, or an event doesn't run that day
 * - `hours_unknown`: the place's hours aren't known, so it may be closed
 * - `late`: an event with a start time is shown at that time, but the stops before it end too
 *   late to get there for the start
 */
export type TripWarning = "closed" | "hours_unknown" | "late";
export type TripStop = {
  kind: "sight" | "event" | "meal" | "rest";
  slug: string | null; // null for rest
  meal: Meal | null;
  at: "restaurant" | "hotel" | null;
  dish: { slug: string; name: string } | null;
  title: string;
  start: string; // HH:MM
  minutes: number;
  location: [number, number] | null; // [lng, lat]
  phone: string | null;
  reason: string;
  /** For the whole party */
  cost: { min: number; max: number } | null;
  suggested: boolean;
  /** Other restaurant slugs for Swap; only on suggested meals */
  alternatives: string[];
  travelNext: { minutes: number; mode: "walk" | "taxi" } | null;
  warnings: TripWarning[];
};
export type TripDay = { date: string; stops: TripStop[] };
export type UnplacedReason = "closed" | "no_room" | "not_available" | "not_on_dates";
export type Trip = {
  version: 1;
  plannedBy: "auto" | "ai";
  notice?: "ai_unavailable";
  days: TripDay[];
  layout: TripLayout;
  hotel: { slug: string; name: string } | null;
  unplaced: { pick: TripPick; reason: UnplacedReason }[];
  cost: { currency: "UZS"; min: number; max: number; unknownFees: boolean };
};
export type ArrangeRequest = { prefs: TripPrefs; picks: TripPick[]; layout?: TripLayout };

export type TripTemplate = {
  slug: string;
  title: string;
  description: string;
  rank: number;
  /** Show only when the trip dates overlap a festival */
  festival: boolean;
  picks: TripPick[];
  prefs: Partial<Pick<TripPrefs, "days" | "pace" | "withKids" | "withElders" | "interests">>;
};
export type SharedTripRequest = { prefs: TripPrefs; layout: TripLayout; hotel?: string };
export type SharedTrip = { id: string; prefs: TripPrefs; trip: Trip };
