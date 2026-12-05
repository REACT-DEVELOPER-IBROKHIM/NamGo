import type {
  CityEvent,
  CitySpot,
  Dish,
  Locale,
  Place,
  ProgramItem,
  TrendingItem,
  TrendingPlace,
  TripTemplate,
} from "@namgo/shared";

// English lives in the document's own fields; other languages override them field by field
type TranslatedLocale = Exclude<Locale, "en">;
type Translations<T> = Partial<Record<TranslatedLocale, Partial<T>>>;
export type Translatable<T, K extends keyof T> = T & {
  translations?: Translations<Pick<T, K>>;
};

export type EventDoc = Translatable<CityEvent, "title" | "venueName" | "description">;
export type ProgramDoc = Translatable<
  ProgramItem,
  "title" | "performer" | "venueName" | "stage" | "description"
>;
export type TrendingDoc = Translatable<TrendingItem, "dish" | "placeName" | "label">;
export type CitySpotDoc = Translatable<CitySpot, "name" | "kind" | "area">;
export type TrendingPlaceDoc = Translatable<TrendingPlace, "name" | "area" | "label">;
export type PlaceDoc = Translatable<Place, "name" | "description">;
export type DishDoc = Translatable<Dish, "name" | "description">;
export type TemplateDoc = Translatable<TripTemplate, "title" | "description">;

const TRANSLATED: Record<TranslatedLocale, true> = { uz: true, ru: true };

// Missing or unknown means English, so clients that predate ?lang keep working
export const parseLocale = (value: string | undefined): Locale =>
  value !== undefined && Object.hasOwn(TRANSLATED, value) ? (value as TranslatedLocale) : "en";

/** The document in one language, English wherever a field has no translation, without the translations map */
export function localize<T>(doc: T & { translations?: Translations<T> }, locale: Locale): T {
  const { translations, ...base } = doc;
  return (locale === "en" ? base : { ...base, ...translations?.[locale] }) as T;
}
