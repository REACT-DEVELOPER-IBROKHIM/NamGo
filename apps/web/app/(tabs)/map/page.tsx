import { unstable_rethrow } from "next/navigation";
import { HotelMap } from "@/components/map/HotelMap";
import { getAtms, getHotels, getRestaurants, getSights, getSightsMap } from "@/lib/api";
import { hotelBadges } from "@/lib/hotels";
import { titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.nav.map);

// The website and API deploy separately. Until the API has a list, the map goes without it
function orNull(error: unknown) {
  // Lets through Next's own signals, such as the one that keeps this page dynamic
  unstable_rethrow(error);
  console.error(error);
  return null;
}

export default async function MapPage() {
  const [{ data: hotels }, restaurants, sights, sightDetails, atms] = await Promise.all([
    getHotels(),
    getRestaurants().catch(orNull),
    getSightsMap().catch(orNull),
    getSights().catch(orNull),
    getAtms().catch(orNull),
  ]);
  return (
    <HotelMap
      hotels={hotels}
      // The accreditation wording is for demos. Production shows only what the ratings say
      badges={hotelBadges(hotels, process.env.VERCEL_ENV === "preview")}
      // A few restaurants are pinned to the city centre because their real place is unknown
      restaurants={restaurants?.filter((restaurant) => restaurant.location_precise) ?? null}
      sights={sights?.features ?? null}
      sightDetails={sightDetails}
      atms={atms?.data ?? null}
    />
  );
}
