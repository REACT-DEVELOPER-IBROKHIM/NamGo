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
    city: "Shahar",
    namangan: "Namangan",
    current: (menu, value) => `${menu}: ${value}`,
  },
  home: {
    title: "Namanganda nimalar boʻlyapti",
    trending: "Hozir mashhur",
    alsoInCity: "Shaharda yana",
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
    body: "Festival maydonlari, diqqatga sazovor joylar, ovqatlanish, turar joylar va avtoturargohlar bitta xaritada.",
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
