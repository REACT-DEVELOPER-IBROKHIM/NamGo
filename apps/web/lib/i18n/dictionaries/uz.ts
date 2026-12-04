import type { Dictionary } from "./en";

// Latin script, with the official ʻ (U+02BB) in oʻ/gʻ and ʼ (U+02BC) for the glottal stop
export const uz: Dictionary = {
  meta: { description: "Namanganga sayohatingizni rejalashtiring" },
  nav: {
    main: "Asosiy menyu",
    explore: "Asosiy",
    map: "Xarita",
    trip: "Sayohatim",
    back: "Orqaga",
  },
  menu: {
    language: "Til",
    current: (menu, value) => `${menu}: ${value}`,
  },
  currency: {
    open: "Valyuta kalkulyatori",
    title: "Valyuta",
    close: "Yopish",
    yourCurrency: "Valyutangiz",
    swap: "Yoʻnalishni almashtirish",
    today: (change: string) => `bugun ${change}`,
    banknotes: (code: string) => `Soʻm kupyuralari ${code} hisobida`,
    source: (date: string) =>
      `Markaziy bankning ${date} uchun rasmiy kursi. Ayirboshlash shoxobchalari va banklarda kurs biroz farq qilishi mumkin.`,
  },
  home: {
    title: "Namanganda nimalar boʻlyapti",
    trending: "Hozir mashhur",
    alsoInCity: "Shaharda yana",
    refreshing: "Yangilanmoqda…",
  },
  status: {
    live: "Hozir boʻlyapti",
    dayOf: (day, total) => `${total} kundan ${day}-kun`,
    ended: "Tugadi",
    // Uzbek keeps the noun singular after a number
    opensIn: (n) => (n === 1 ? "Ertaga ochiladi" : `${n} kundan keyin ochiladi`),
  },
  event: {
    title: "Tadbir haqida",
    body: (id) => `«${id}» uchun sanalar, joylar va dastur.`,
    planVisit: "Tashrifni rejalashtirish",
  },
  plan: {
    body: "Kelish sanasi, kunlar soni, qayerdan kelasiz, transport, byudjet va qiziqishlar.",
  },
  itinerary: {
    title: "Sayohat rejangiz",
    body: "Kunma-kun reja: tadbirlar, ovqatlanish, diqqatga sazovor joylar va avtoturargohlar.",
  },
  map: {
    title: "Shahar xaritasi",
    hotels: "Mehmonxonalar",
    restaurants: "Restoranlar",
    restaurantsSoon: "Restoranlar tez kunda",
    satellite: "Sputnik",
    locate: "Joylashuvimni koʻrsatish",
    youAreHere: "Siz shu yerdasiz",
    locationErrors: {
      blocked: "Sozlamalarda joylashuvga ruxsat bering",
      notFound: "Joylashuvingiz topilmadi",
    },
  },
  hotel: {
    types: {
      hotel: "Mehmonxona",
      hostel: "Xostel",
      resort: "Dam olish maskani",
      bed_and_breakfast: "Nonushtali mehmonxona",
      serviced_accommodation: "Xizmat koʻrsatiladigan turar joy",
      apartment_hotel: "Apart-mehmonxona",
    },
    reviews: (n) => `${n} ta sharh`,
    stars: (n) => `${n} yulduz`,
    priceFrom: (price) => `${price} dan`,
    perNight: "/ kecha",
    directions: "Yoʻnalish",
    call: "Qoʻngʻiroq",
    close: "Yopish",
  },
  trip: { body: "Saqlangan rejangiz shu yerda chiqadi." },
  common: { comingSoon: "Tez kunda", loading: "Yuklanmoqda" },
  error: {
    title: "Nimadir xato ketdi",
    body: "Sahifani yuklab boʻlmadi. Internet aloqasini tekshirib, qaytadan urinib koʻring.",
    retry: "Qayta urinish",
    home: "Bosh sahifaga",
  },
  notFound: {
    title: "Bunday sahifa yoʻq",
    body: "Havola eskirgan yoki tadbir allaqachon tugagan boʻlishi mumkin.",
    back: "Asosiyga qaytish",
  },
};
