import type {
  ArrangeRequest,
  CityEvent,
  Dish,
  Hotel,
  Locale,
  RestaurantSummary,
  Sight,
} from "@namgo/shared";
import type { Db } from "mongodb";
import type { DishDoc, EventDoc } from "../i18n.ts";
import { localize } from "../i18n.ts";
import type { SightDoc } from "../sights.ts";

/** Everything the planner may place, already in the visitor's language */
export type Catalog = {
  sights: Map<string, Sight>;
  events: Map<string, CityEvent>;
  dishes: Map<string, Dish>;
  /** Every restaurant with a precise location, plus any picked or serving one */
  restaurants: RestaurantSummary[];
  hotel: Hotel | null;
};

const SUMMARY = { _id: 0, alt_names: 0, links: 0, category: 0 } as const;

/** A stored sight in the visitor's language, in the sights API's own shape. The planner never shows a 3D model, so it leaves model3d out */
function toSight(doc: SightDoc, locale: Locale): Sight {
  const { model3d: _model, ...sight } = localize<Omit<SightDoc, "translations">>(doc, locale);
  return {
    ...sight,
    created_at: sight.created_at.toISOString(),
    updated_at: sight.updated_at.toISOString(),
  };
}

/** Reads what `arrange` needs for one request, in the visitor's language */
export async function loadCatalog(
  db: Db,
  request: ArrangeRequest,
  locale: Locale,
): Promise<Catalog> {
  const sightSlugs = new Set<string>();
  const dishSlugs = new Set<string>();
  const restaurantSlugs = new Set<string>();
  let hotelSlug: string | undefined;

  for (const pick of request.picks) {
    if (pick.kind === "sight") sightSlugs.add(pick.slug);
    else if (pick.kind === "dish") dishSlugs.add(pick.slug);
    else if (pick.kind === "restaurant") restaurantSlugs.add(pick.slug);
    else if (pick.kind === "hotel") hotelSlug ??= pick.slug;
  }
  for (const day of request.layout ?? []) {
    for (const stop of day) {
      if (stop.kind === "sight") sightSlugs.add(stop.slug);
      else if (stop.kind === "meal") {
        if (stop.at === "restaurant") restaurantSlugs.add(stop.slug);
        if (stop.dish !== undefined) dishSlugs.add(stop.dish);
      }
    }
  }

  const [sightDocs, eventDocs, dishDocs, hotel] = await Promise.all([
    db
      .collection<SightDoc>("sights")
      // Only active sights, as every /sights route shows
      .find({ slug: { $in: [...sightSlugs] }, status: "active" }, { projection: { _id: 0 } })
      .toArray(),
    db
      .collection<EventDoc>("events")
      .find({}, { projection: { _id: 0 } })
      .toArray(),
    db
      .collection<DishDoc>("dishes")
      .find({ slug: { $in: [...dishSlugs] } }, { projection: { _id: 0 } })
      .toArray(),
    hotelSlug === undefined
      ? null
      : db.collection<Hotel>("hotels").findOne({ slug: hotelSlug }, { projection: { _id: 0 } }),
  ]);

  for (const doc of dishDocs) for (const slug of doc.served_at) restaurantSlugs.add(slug);
  const restaurants = await db
    .collection<RestaurantSummary>("restaurants")
    .find(
      { $or: [{ location_precise: true }, { slug: { $in: [...restaurantSlugs] } }] },
      { projection: SUMMARY },
    )
    .sort({ slug: 1 })
    .toArray();

  const bySlug = <T extends { slug: string }>(items: T[]) =>
    new Map(items.map((item) => [item.slug, item]));
  return {
    sights: bySlug(sightDocs.map((doc) => toSight(doc, locale))),
    events: bySlug(eventDocs.map((doc) => localize<CityEvent>(doc, locale))),
    dishes: bySlug(dishDocs.map((doc) => localize<Dish>(doc, locale))),
    restaurants,
    hotel,
  };
}
