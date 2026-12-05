import type { CityEvent, Dish, TripPick } from "@namgo/shared";

type Named = { slug: string; name: string };

export const pickKey = (pick: TripPick): string => `${pick.kind}:${pick.slug}`;

/** Display names for picks, keyed by `pickKey`. A catalog that failed to load is left out */
export function buildNames(catalogs: {
  dishes?: Dish[] | null;
  sights?: Named[] | null;
  events?: CityEvent[] | null;
  restaurants?: Named[] | null;
  hotels?: Named[] | null;
}): Record<string, string> {
  const names: Record<string, string> = {};
  const add = (kind: TripPick["kind"], items: Named[] | null | undefined) => {
    for (const { slug, name } of items ?? []) names[pickKey({ kind, slug })] = name;
  };
  add("dish", catalogs.dishes);
  add("sight", catalogs.sights);
  add(
    "event",
    catalogs.events?.map((e) => ({ slug: e.slug, name: e.title })),
  );
  add("restaurant", catalogs.restaurants);
  add("hotel", catalogs.hotels);
  return names;
}
