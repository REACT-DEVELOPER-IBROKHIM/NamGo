import type { CityEvent, Dish, Hotel, RestaurantSummary, Sight } from "@namgo/shared";

/** Everything the planner may place, already in the visitor's language */
export type Catalog = {
  sights: Map<string, Sight>;
  events: Map<string, CityEvent>;
  dishes: Map<string, Dish>;
  /** Every restaurant with a precise location, plus any picked or serving one */
  restaurants: RestaurantSummary[];
  hotel: Hotel | null;
};
