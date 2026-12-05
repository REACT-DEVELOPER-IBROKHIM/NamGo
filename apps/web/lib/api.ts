import "server-only";
import type {
  ArrangeRequest,
  AssistantReply,
  AssistantRequest,
  AtmList,
  CityEvent,
  CitySpot,
  Dish,
  DishDetail,
  HotelList,
  ProgramItem,
  RestaurantList,
  SharedTrip,
  SharedTripRequest,
  SightList,
  SightMap,
  TrendingItem,
  TrendingPlace,
  Trip,
  TripTemplate,
} from "@namgo/shared";
import { connection } from "next/server";
import { getLocale } from "./i18n/server";

export class ApiError extends Error {
  readonly status: number;

  constructor(path: string, status: number, method = "GET") {
    super(`${method} ${path} failed: ${status}`);
    this.name = "ApiError";
    this.status = status;
  }
}

function apiUrl(): string {
  const url = process.env.API_URL;
  if (url) return url;
  // Localhost only makes sense in dev; in prod a missing var should fail loudly
  if (process.env.NODE_ENV === "production") throw new Error("API_URL is not set");
  return "http://localhost:4000";
}

async function apiGet<T>(path: string): Promise<T> {
  // Render at request time: the API isn't reachable at build. Revisit per endpoint once data can be cached
  await connection();
  const res = await fetch(`${apiUrl()}${path}`, { cache: "no-store" });
  if (!res.ok) throw new ApiError(path, res.status);
  return res.json() as Promise<T>;
}

// Content in the reader's language; the API falls back to English field by field
const localized = async (path: string) => `${path}?lang=${await getLocale()}`;

export const getEvents = async () => apiGet<CityEvent[]>(await localized("/events"));
/** An event's sessions by date and time. Empty, not an error, while the API predates the endpoint */
export async function getProgram(eventSlug: string): Promise<ProgramItem[]> {
  try {
    return await apiGet<ProgramItem[]>(
      await localized(`/events/${encodeURIComponent(eventSlug)}/program`),
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return [];
    throw error;
  }
}

export const getTrending = async () => apiGet<TrendingItem[]>(await localized("/trending"));

// Web and API deploy in any order: a list the API doesn't have yet reads as empty, hiding its section
async function newerList<T>(path: string): Promise<T[]> {
  try {
    return await apiGet<T[]>(await localized(path));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return [];
    throw error;
  }
}

export const getTrendingPlaces = () => newerList<TrendingPlace>("/trending/places");
export const getSpots = () => newerList<CitySpot>("/spots");

// 50 is the API's page limit. Past that, load hotels by map area instead
export const getHotels = () => apiGet<HotelList>("/hotels?limit=50");

/** Every restaurant, a page of 50 at a time. Past a few pages, load restaurants by map area instead */
export async function getRestaurants() {
  const page = (n: number) => apiGet<RestaurantList>(`/restaurants?limit=50&page=${n}`);
  const first = await page(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(first.meta.pages - 1, 0) }, (_, i) => page(i + 2)),
  );
  return [first, ...rest].flatMap((list) => list.data);
}

/** Every ATM. There are few enough for one request */
export const getAtms = () => apiGet<AtmList>("/atms");

/** Every sight with a location, as GeoJSON, with names in every language for the pins */
export const getSightsMap = async () => apiGet<SightMap>(await localized("/sights/map"));

/** Every sight in the reader's language, for the details card. 100 is the API's page limit */
export const getSights = async () =>
  (await apiGet<SightList>(`${await localized("/sights")}&limit=100`)).data;

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${apiUrl()}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new ApiError(path, res.status, "POST");
  return res.json() as Promise<T>;
}

export const askAssistant = async (request: AssistantRequest) =>
  apiPost<AssistantReply>(await localized("/assistant"), request);

export const getDishes = async () => apiGet<Dish[]>(await localized("/dishes"));

/** A 404 gives null */
export async function getDish(slug: string): Promise<DishDetail | null> {
  try {
    return await apiGet<DishDetail>(await localized(`/dishes/${encodeURIComponent(slug)}`));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export const getTripTemplates = async () =>
  apiGet<TripTemplate[]>(await localized("/trips/templates"));

export const arrangeTrip = async (request: ArrangeRequest) =>
  apiPost<Trip>(await localized("/trips/arrange"), request);

/** Shared trips hold no text, so there is no language */
export const shareTrip = (request: SharedTripRequest) =>
  apiPost<{ id: string }>("/trips/shared", request);

/** A 404 gives null */
export async function getSharedTrip(id: string): Promise<SharedTrip | null> {
  try {
    return await apiGet<SharedTrip>(await localized(`/trips/shared/${encodeURIComponent(id)}`));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
