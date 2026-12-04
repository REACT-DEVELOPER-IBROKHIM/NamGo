import type { Dictionary } from "./en";

// Russian picks the noun form by number: 1 день, 2 дня, 5 дней, 21 день
const plural = new Intl.PluralRules("ru");
const DAYS: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "день", few: "дня" };
const days = (n: number) => `${n} ${DAYS[plural.select(n)] ?? "дней"}`;

export const ru: Dictionary = {
  meta: { description: "Спланируйте поездку по Намангану" },
  nav: {
    main: "Основное меню",
    explore: "Обзор",
    map: "Карта",
    trip: "Моя поездка",
    back: "Назад",
  },
  menu: {
    language: "Язык",
    city: "Город",
    namangan: "Наманган",
    current: (menu, value) => `${menu}: ${value}`,
  },
  home: {
    title: "Что происходит в Намангане",
    trending: "Сейчас в тренде",
    alsoInCity: "Ещё в городе",
  },
  status: {
    live: "Идёт сейчас",
    dayOf: (day, total) => `День ${day} из ${total}`,
    ended: "Завершено",
    opensIn: (n) => (n === 1 ? "Откроется завтра" : `Откроется через ${days(n)}`),
  },
  event: {
    title: "О событии",
    body: (id) => `Даты, площадки и главное в программе «${id}».`,
    planVisit: "Спланировать визит",
  },
  plan: { body: "Дата приезда, сколько дней, откуда едете, транспорт, бюджет и интересы." },
  itinerary: {
    title: "Ваш маршрут",
    body: "План по дням: события, еда, достопримечательности и парковки.",
  },
  map: {
    title: "Карта города",
    body: "Площадки фестиваля, достопримечательности, еда, жильё и парковки на одной карте.",
  },
  trip: { body: "Здесь появится ваш сохранённый план." },
  common: { comingSoon: "Скоро", loading: "Загрузка" },
  error: {
    title: "Что-то пошло не так",
    body: "Не удалось загрузить страницу. Проверьте подключение и попробуйте снова.",
    retry: "Повторить",
    home: "На главную",
  },
  notFound: {
    title: "Такой страницы нет",
    body: "Возможно, ссылка устарела или событие уже закончилось.",
    back: "Вернуться к обзору",
  },
};
