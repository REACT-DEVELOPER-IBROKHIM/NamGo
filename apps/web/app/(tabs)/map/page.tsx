import { HotelMap } from "@/components/map/HotelMap";
import { getHotels } from "@/lib/api";
import { titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.nav.map);

export default async function MapPage() {
  const { data } = await getHotels();
  return <HotelMap hotels={data} />;
}
