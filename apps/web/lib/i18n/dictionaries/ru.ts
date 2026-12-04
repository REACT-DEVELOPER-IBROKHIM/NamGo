import type { Dictionary } from "./en";

// Russian picks the noun form by number: 1 день, 2 дня, 5 дней, 21 день
const plural = new Intl.PluralRules("ru");
const count = (n: number, one: string, few: string, many: string) => {
  const forms: Partial<Record<Intl.LDMLPluralRule, string>> = { one, few };
  return `${n} ${forms[plural.select(n)] ?? many}`;
};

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
    current: (menu, value) => `${menu}: ${value}`,
  },
  currency: {
    open: "Конвертер валют",
    title: "Валюта",
    close: "Закрыть",
    yourCurrency: "Ваша валюта",
    swap: "Поменять направление",
    today: (change: string) => `${change} за день`,
    banknotes: (code: string) => `Купюры сума в ${code}`,
    source: (date: string) =>
      `Официальный курс Центробанка на ${date}. В обменниках и банках курс может немного отличаться.`,
  },
  home: {
    title: "Что происходит в Намангане",
    trending: "Сейчас в тренде",
    alsoInCity: "Ещё в городе",
    refreshing: "Обновляем…",
  },
  status: {
    live: "Идёт сейчас",
    dayOf: (day, total) => `День ${day} из ${total}`,
    ended: "Завершено",
    opensIn: (n) =>
      n === 1 ? "Откроется завтра" : `Откроется через ${count(n, "день", "дня", "дней")}`,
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
    hotels: "Отели",
    restaurants: "Рестораны",
    restaurantsSoon: "Рестораны скоро появятся",
    satellite: "Спутник",
    locate: "Показать, где я",
    youAreHere: "Вы здесь",
    locationErrors: {
      blocked: "Разрешите доступ к геопозиции в настройках",
      notFound: "Не удалось определить, где вы",
    },
  },
  hotel: {
    types: {
      hotel: "Отель",
      hostel: "Хостел",
      resort: "Курортный отель",
      bed_and_breakfast: "Отель с завтраком",
      serviced_accommodation: "Апартаменты с обслуживанием",
      apartment_hotel: "Апарт-отель",
    },
    reviews: (n) => count(n, "отзыв", "отзыва", "отзывов"),
    stars: (n) => count(n, "звезда", "звезды", "звёзд"),
    priceFrom: (price) => `От ${price}`,
    perNight: "/ ночь",
    directions: "Маршрут",
    call: "Позвонить",
    close: "Закрыть",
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
