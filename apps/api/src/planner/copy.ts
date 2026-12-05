import type { Locale } from "@namgo/shared";

/** The one-line reasons and titles the planner writes on stops */
export type Reasons = {
  picked: string;
  festival: string;
  /** A restaurant on the dish's own list of places that serve it */
  serves: (dish: string) => string;
  /** A restaurant found only by its cuisine: a guess, not a known fact */
  usuallyHas: (dish: string, cuisine: string) => string;
  suggested: (rating: number | null) => string;
  breakfast: string;
  rest: string;
  restTitle: string;
  breakfastTitle: string;
};

/**
 * Cuisine names in the data are English. Common ones are written in the visitor's language so
 * the reason reads naturally; any other is shown as the data has it
 */
const CUISINES: Record<"uz" | "ru", Record<string, string>> = {
  uz: {
    uzbek: "Oʻzbek",
    russian: "Rus",
    european: "Yevropa",
    turkish: "Turk",
    korean: "Koreys",
    chinese: "Xitoy",
    italian: "Italyan",
    georgian: "Gruzin",
  },
  ru: {
    uzbek: "Узбекская",
    russian: "Русская",
    european: "Европейская",
    turkish: "Турецкая",
    korean: "Корейская",
    chinese: "Китайская",
    italian: "Итальянская",
    georgian: "Грузинская",
  },
};
const cuisineIn = (locale: "uz" | "ru", cuisine: string) =>
  CUISINES[locale][cuisine.toLowerCase()] ?? null;

const COPY: Record<Locale, Reasons> = {
  en: {
    picked: "You picked this",
    festival: "Part of the festival, on only these days",
    serves: (dish) => `Serves ${dish}`,
    usuallyHas: (dish, cuisine) => `${cuisine} cuisine — usually has ${dish}`,
    suggested: (rating) =>
      rating === null
        ? "Near your route and in your budget"
        : `Near your route, rated ${rating.toFixed(1)}`,
    breakfast: "Start the day at your hotel",
    rest: "A break before the afternoon",
    restTitle: "Rest",
    breakfastTitle: "Breakfast at your hotel",
  },
  uz: {
    picked: "Siz tanlagansiz",
    festival: "Festival dasturidan, faqat shu kunlarda",
    serves: (dish) => `Bu yerda bor: ${dish}`,
    usuallyHas: (dish, cuisine) =>
      `${cuisineIn("uz", cuisine) ?? cuisine} oshxonasi — odatda ${dish} boʻladi`,
    suggested: (rating) =>
      rating === null
        ? "Yoʻlingizga yaqin va byudjetingizga mos"
        : `Yoʻlingizga yaqin, reytingi ${rating.toFixed(1)}`,
    breakfast: "Kunni mehmonxonada boshlang",
    rest: "Tushdan keyin dam olish",
    restTitle: "Dam olish",
    breakfastTitle: "Mehmonxonada nonushta",
  },
  ru: {
    picked: "Вы выбрали это",
    festival: "Часть фестиваля, только в эти дни",
    serves: (dish) => `Здесь подают: ${dish}`,
    usuallyHas: (dish, cuisine) => {
      const name = cuisineIn("ru", cuisine);
      return name
        ? `${name} кухня — обычно есть ${dish}`
        : `Кухня: ${cuisine} — обычно есть ${dish}`;
    },
    suggested: (rating) =>
      rating === null
        ? "Рядом с маршрутом и по вашему бюджету"
        : `Рядом с маршрутом, рейтинг ${rating.toFixed(1)}`,
    breakfast: "Начните день в отеле",
    rest: "Перерыв перед второй половиной дня",
    restTitle: "Отдых",
    breakfastTitle: "Завтрак в отеле",
  },
};

export function reasons(locale: Locale): Reasons {
  return COPY[locale];
}
