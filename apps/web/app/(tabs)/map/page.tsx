import { unstable_rethrow } from "next/navigation";
import { HotelMap } from "@/components/map/HotelMap";
import { getHotels, getRestaurants } from "@/lib/api";
import { titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.nav.map);

export default async function MapPage() {
  const [{ data: hotels }, restaurants] = await Promise.all([
    getHotels(),
    // The website and API deploy separately. Until the API has restaurants, the map shows hotels alone
    getRestaurants().catch((error: unknown) => {
      // Lets through Next's own signals, such as the one that keeps this page dynamic
      unstable_rethrow(error);
      console.error(error);
      return null;
    }),
  ]);
  return (
    <HotelMap
      hotels={hotels}
      // A few restaurants are pinned to the city centre because their real place is unknown
      restaurants={restaurants?.filter((restaurant) => restaurant.location_precise) ?? null}
    />
  );
}
