import type { Locale } from "@namgo/shared";

/** The one-line reasons and titles the planner writes on stops */
export type Reasons = {
  picked: string;
  festival: string;
  serves: (dish: string) => string;
  suggested: (rating: number | null) => string;
  breakfast: string;
  rest: string;
  restTitle: string;
  breakfastTitle: string;
};

const COPY: Record<Locale, Reasons> = {
  en: {
    picked: "You picked this",
    festival: "Part of the festival, on only these days",
    serves: (dish) => `Serves ${dish}`,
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
