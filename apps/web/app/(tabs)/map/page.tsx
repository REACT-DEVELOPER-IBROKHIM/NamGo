import type { Metadata } from "next";
import { HotelMap } from "@/components/map/HotelMap";
import { getHotels } from "@/lib/api";

export const metadata: Metadata = { title: "Map" };

export default async function MapPage() {
  const { data } = await getHotels();
  return <HotelMap hotels={data} />;
}
