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
    guide: "Гид",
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
    guideTitle: "Сомневаетесь в цене?",
    guideBody: "Спросите гида о честной цене такси, ценах на рынке или о помощи.",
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
    sights: "Достопримечательности",
    sightsSoon: "Достопримечательности скоро появятся",
    places: "Места",
    satellite: "Спутник",
    locate: "Показать, где я",
    youAreHere: "Вы здесь",
    locationErrors: {
      blocked: "Разрешите доступ к геопозиции в настройках",
      notFound: "Не удалось определить, где вы",
    },
  },
  sight: {
    model: (name: string) => `3D-модель: ${name}`,
    close: "Закрыть",
    loading: "Загружаем 3D-модель",
    failed: "Не удалось загрузить 3D-модель",
    hint: "Потяните, чтобы повернуть",
    stylized: "Стилизованная модель, не точная копия",
    view3d: "Смотреть в 3D",
    hours: (hours: string) => `Открыто: ${hours}`,
    fee: (fee: string) => `Вход: ${fee}`,
    approximate: "Метка стоит в городе, а не на самом месте",
    categories: {
      park: "Парк",
      historical: "Исторический памятник",
      religious: "Религиозное место",
      museum: "Музей",
      culture: "Культура",
      market: "Рынок",
      food: "Еда",
      sport: "Спорт",
      archaeological: "Археологический памятник",
      pilgrimage: "Место паломничества",
      wellness: "Оздоровление",
      crafts: "Ремёсла",
      nature: "Природа",
      event: "Событие",
      entertainment: "Развлечения",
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
  restaurant: {
    types: {
      restaurant: "Ресторан",
      cafe: "Кафе",
      fast_food: "Фастфуд",
      canteen: "Столовая",
      tea_house: "Чайхана",
    },
    services: { dine_in: "В зале", takeaway: "С собой", delivery: "Доставка" },
    perPerson: "на человека",
    openAllDay: "Круглосуточно",
    today: (hours) => `Сегодня ${hours}`,
    closedToday: "Сегодня закрыто",
  },
  trip: { body: "Здесь появится ваш сохранённый план." },
  guide: {
    eyebrow: "Ваш гид в Намангане",
    title: "Спросите, прежде чем платить",
    intro:
      "Я знаю обычные местные цены на такси и на базаре, и подскажу, куда звонить, если что-то случилось.",
    starters: {
      taxi: "Цены на такси",
      prices: "Цены на рынке",
      report: "Сообщить о проблеме",
      emergency: "Экстренные номера",
    },
    placeholder: "Спросите о цене или проблеме…",
    send: "Отправить",
    attach: "Добавить фото",
    removePhoto: "Убрать фото",
    photo: "Фото",
    thinking: "Гид печатает",
    you: "Вы",
    som: "сум",
    demo: "Демо-оценка",
    call: (phone) => `Позвонить ${phone}`,
    photoSoon:
      "Проверка цены по фото скоро появится. Пока напишите, что это за товар, и я покажу обычную цену.",
    unavailable:
      "Сейчас не могу ответить. Попробуйте чуть позже. В экстренной ситуации звоните 112.",
    offline: "Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.",
  },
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
