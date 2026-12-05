import { unstable_rethrow } from "next/navigation";
import type { HotelBadgeKind } from "@/components/map/HotelBadge";
import { HotelMap } from "@/components/map/HotelMap";
import { getAtms, getHotels, getRestaurants, getSights, getSightsMap } from "@/lib/api";
import { topRatedSlugs } from "@/lib/hotels";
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
  // The accreditation wording is for demos. Production shows only what the ratings say
  const badgeKind: HotelBadgeKind =
    process.env.VERCEL_ENV === "preview" ? "accredited" : "topRated";
  return (
    <HotelMap
      hotels={hotels}
      badgedHotels={topRatedSlugs(hotels)}
      badgeKind={badgeKind}
      // A few restaurants are pinned to the city centre because their real place is unknown
      restaurants={restaurants?.filter((restaurant) => restaurant.location_precise) ?? null}
      sights={sights?.features ?? null}
      sightDetails={sightDetails}
      atms={atms?.data ?? null}
    />
  );
}
