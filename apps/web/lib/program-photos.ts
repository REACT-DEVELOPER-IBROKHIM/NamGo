import type { StaticImageData } from "next/image";
import bikeRide from "@/assets/program/bike-ride.jpg";
import bouquetWorkshop from "@/assets/program/bouquet-workshop.jpg";
import carParade from "@/assets/program/car-parade.jpg";
import closingGala from "@/assets/program/closing-gala.jpg";
import costumeParade from "@/assets/program/costume-parade.jpg";
import eveningConcert from "@/assets/program/evening-concert.jpg";
import floatParade from "@/assets/program/float-parade.jpg";
import folkCircle from "@/assets/program/folk-circle.jpg";
import folkEnsemble from "@/assets/program/folk-ensemble.jpg";
import giantPuppets from "@/assets/program/giant-puppets.jpg";
import littlePetals from "@/assets/program/little-petals.jpg";
import nightLights from "@/assets/program/night-lights.jpg";
import openingCeremony from "@/assets/program/opening-ceremony.jpg";
import pottery from "@/assets/program/pottery.jpg";
import puppetShow from "@/assets/program/puppet-show.jpg";
import streetDance from "@/assets/program/street-dance.jpg";

// Bundled like event posters, keyed by the program item's act. Credits in assets/CREDITS.md
const photos: Record<string, StaticImageData> = {
  "bike-ride": bikeRide,
  "bouquet-workshop": bouquetWorkshop,
  "car-parade": carParade,
  "closing-gala": closingGala,
  "costume-parade": costumeParade,
  "evening-concert": eveningConcert,
  "float-parade": floatParade,
  "folk-circle": folkCircle,
  "folk-ensemble": folkEnsemble,
  "giant-puppets": giantPuppets,
  "little-petals": littlePetals,
  "night-lights": nightLights,
  "opening-ceremony": openingCeremony,
  pottery: pottery,
  "puppet-show": puppetShow,
  "street-dance": streetDance,
};

export function programPhoto(act: string): StaticImageData | undefined {
  return photos[act];
}
