import type { SightFeature, SightList } from "@namgo/shared";

/** A sight in the reader's language, with what the details card shows */
export type SightDetails = SightList["data"][number];

/**
 * The sights CityMap draws as 3D models. null when none has a model, so the map stays flat
 * and doesn't tilt over sights it can't show in 3D
 */
export function withModels(sights: SightFeature[] | null) {
  const models = sights?.filter((sight) => sight.properties.model3d) ?? [];
  return models.length > 0 ? models : null;
}

/** Google Maps directions to a [lng, lat] point */
export const directionsUrl = ([lng, lat]: [number, number]) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
