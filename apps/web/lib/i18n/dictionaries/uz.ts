import type { Dictionary } from "./en";

// Latin script, with the official ʻ (U+02BB) in oʻ/gʻ and ʼ (U+02BC) for the glottal stop
export const uz: Dictionary = {
  meta: { description: "Namanganga sayohatingizni rejalashtiring" },
  nav: {
    main: "Asosiy menyu",
    explore: "Asosiy",
    map: "Xarita",
    trip: "Sayohatim",
    guide: "Gid",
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
    guideTitle: "Narxga ishonchingiz komilmi?",
    guideBody: "Gidingizdan taksi va bozordagi adolatli narxlarni soʻrang yoki yordam oling.",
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
    sights: "Diqqatga sazovor joylar",
    sightsSoon: "Diqqatga sazovor joylar tez kunda",
    places: "Joylar",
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
  restaurant: {
    types: {
      restaurant: "Restoran",
      cafe: "Kafe",
      fast_food: "Fast-fud",
      canteen: "Oshxona",
      tea_house: "Choyxona",
    },
    services: { dine_in: "Joyida", takeaway: "Olib ketish", delivery: "Yetkazib berish" },
    perPerson: "bir kishiga",
    openAllDay: "24 soat ochiq",
    today: (hours) => `Bugun ${hours}`,
    closedToday: "Bugun yopiq",
  },
  trip: { body: "Saqlangan rejangiz shu yerda chiqadi." },
  guide: {
    eyebrow: "Namangandagi gidingiz",
    title: "Toʻlashdan oldin soʻrang",
    intro:
      "Men taksi va bozordagi odatiy mahalliy narxlarni bilaman, biror muammo boʻlsa, kimga murojaat qilishni aytaman.",
    starters: {
      taxi: "Taksi narxlari",
      prices: "Bozor narxlari",
      report: "Muammo haqida xabar berish",
      emergency: "Favqulodda raqamlar",
    },
    placeholder: "Narx yoki muammo haqida soʻrang…",
    send: "Yuborish",
    attach: "Rasm qoʻshish",
    removePhoto: "Rasmni olib tashlash",
    photo: "Rasm",
    thinking: "Gid yozmoqda",
    you: "Siz",
    som: "soʻm",
    demo: "Demo hisob",
    call: (phone) => `${phone} raqamiga qoʻngʻiroq`,
    photoSoon:
      "Rasm orqali narxni tekshirish tez kunda qoʻshiladi. Hozircha mahsulot nomini yozing, odatiy narxini koʻrsataman.",
    unavailable:
      "Hozir javob bera olmayman. Birozdan soʻng qayta urinib koʻring. Favqulodda holatda 112 ga qoʻngʻiroq qiling.",
    offline: "Serverga ulanib boʻlmadi. Internet aloqasini tekshirib, qaytadan urinib koʻring.",
  },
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
