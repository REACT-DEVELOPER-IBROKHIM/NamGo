// Yandex Maps is what people in Uzbekistan use; its links open the app on phones
const BASE = "https://yandex.uz/maps/";

// Namangan city centre, [lng, lat] like GeoJSON
const NAMANGAN: [number, number] = [71.6726, 40.9983];

/** A route from wherever the visitor is: an empty start means "my location" */
export const yandexRoute = ([lng, lat]: [number, number]) =>
  `${BASE}?${new URLSearchParams({ rtext: `~${lat},${lng}`, rtt: "auto" })}`;

/** A route when the place has a point, otherwise a search for its name */
export const yandexFor = ({
  name,
  location,
}: {
  name: string;
  location?: { coordinates: [number, number] };
}) => (location ? yandexRoute(location.coordinates) : yandexSearch(`${name}, Namangan`));

/** Places matching the text around Namangan, for things without one fixed point */
export const yandexSearch = (text: string) =>
  `${BASE}?${new URLSearchParams({ text, ll: NAMANGAN.join(","), z: "13" })}`;
