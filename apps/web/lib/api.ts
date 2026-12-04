import "server-only";
import type { CityEvent, HotelList, TrendingItem } from "@namgo/shared";
import { connection } from "next/server";

export class ApiError extends Error {
  readonly status: number;

  constructor(path: string, status: number) {
    super(`GET ${path} failed: ${status}`);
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

export const getEvents = () => apiGet<CityEvent[]>("/events");
export const getTrending = () => apiGet<TrendingItem[]>("/trending");
// 50 is the API's page limit. Past that, load hotels by map area instead
export const getHotels = () => apiGet<HotelList>("/hotels?limit=50");
