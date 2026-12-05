import { unstable_rethrow } from "next/navigation";
import { TripScreen } from "@/components/trip/TripScreen";
import {
  getDishes,
  getEvents,
  getHotels,
  getRestaurants,
  getSights,
  getTripTemplates,
} from "@/lib/api";
import { today } from "@/lib/clock";
import { titleFrom } from "@/lib/i18n/server";
import { getExchangeRates } from "@/lib/rates";
import { buildNames } from "@/lib/trip/names";

export const generateMetadata = titleFrom((t) => t.nav.trip);

// The website and API deploy separately. Until the API has a list, the screen goes without it
function orNull(error: unknown) {
  // Lets through Next's own signals, such as the one that keeps this page dynamic
  unstable_rethrow(error);
  console.error(error);
  return null;
}

export default async function TripPage() {
  const [templates, events, dishes, sights, restaurants, hotels, rates] = await Promise.all([
    getTripTemplates().catch(orNull),
    getEvents().catch(orNull),
    getDishes().catch(orNull),
    getSights().catch(orNull),
    getRestaurants().catch(orNull),
    getHotels().catch(orNull),
    getExchangeRates(),
  ]);
  const usdRate = rates?.rates.find((r) => r.code === "USD")?.rate ?? null;
  return (
    <TripScreen
      templates={templates ?? []}
      events={events ?? []}
      names={buildNames({ dishes, sights, events, restaurants, hotels: hotels?.data })}
      today={today()}
      usdRate={usdRate}
    />
  );
}
