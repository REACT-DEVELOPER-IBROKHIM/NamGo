import type { CityEvent } from "@namgo/shared";
import type { DishDoc, TemplateDoc } from "./i18n.ts";

const UZ = ["Uzbek"];

// Dish facts marked "verified" come from the public pages named above each dish; the rest is demo.
// Prices are copied from the `plov` and `somsa` entries in seed-guide.ts (UZS, one portion or piece).
export const dishes: DishDoc[] = [
  {
    // Plov: https://en.wikipedia.org/wiki/List_of_Uzbek_dishes (wedding context not in source, so demo)
    slug: "wedding-plov",
    name: "Wedding plov",
    description:
      "Festive plov cooked in a huge cauldron for celebrations, with rice, lamb and carrots.",
    meal: ["lunch", "dinner"],
    vegetarian: false,
    price: { currency: "UZS", min: 35000, max: 50000 },
    served_at: [],
    served_by_cuisine: UZ,
    source: "demo",
    translations: {
      uz: {
        name: "Toʻy oshi",
        description: "Bayramlarda katta qozonda guruch, goʻsht va sabzi bilan pishiriladigan oshi.",
      },
      ru: {
        name: "Свадебный плов",
        description:
          "Праздничный плов из риса, баранины и моркови, который готовят в огромном казане.",
      },
    },
  },
  {
    // No source read for somsa: demo
    slug: "tandir-somsa",
    name: "Tandir somsa",
    description: "Pastry with a meat and onion filling, baked on the wall of a clay tandir oven.",
    meal: ["lunch", "dinner"],
    vegetarian: false,
    price: { currency: "UZS", min: 6000, max: 10000 },
    served_at: [],
    served_by_cuisine: UZ,
    source: "demo",
    translations: {
      uz: {
        name: "Tandir somsa",
        description: "Goʻsht va piyoz solingan, tandir devorida pishiriladigan xamir taom.",
      },
      ru: {
        name: "Тандырная самса",
        description: "Выпечка с начинкой из мяса и лука, запечённая на стенке глиняного тандыра.",
      },
    },
  },
  {
    // No source read for kazan kabob: demo
    slug: "kazan-kabob",
    name: "Kazan kabob",
    description: "Pieces of meat and potatoes fried in a kazan cauldron until golden.",
    meal: ["lunch", "dinner"],
    vegetarian: false,
    price: null,
    served_at: [],
    served_by_cuisine: UZ,
    source: "demo",
    translations: {
      uz: {
        name: "Qozon kabob",
        description: "Qozonda qizartirib pishirilgan goʻsht va kartoshka boʻlaklari.",
      },
      ru: {
        name: "Казан-кабоб",
        description: "Кусочки мяса и картофеля, обжаренные в казане до золотистой корочки.",
      },
    },
  },
  {
    // No source read for shashlik: demo
    slug: "shashlik",
    name: "Shashlik",
    description: "Skewers of marinated meat grilled over charcoal, served with onions and bread.",
    meal: ["dinner"],
    vegetarian: false,
    price: null,
    served_at: [],
    served_by_cuisine: UZ,
    source: "demo",
    translations: {
      uz: {
        name: "Shashlik",
        description:
          "Koʻmirda pishirilgan marinadlangan goʻsht sixlari, piyoz va non bilan beriladi.",
      },
      ru: {
        name: "Шашлык",
        description: "Шпажки маринованного мяса на углях, подаются с луком и лепёшкой.",
      },
    },
  },
  {
    // No source read for lagman: demo
    slug: "lagman",
    name: "Lagman",
    description: "Hand-pulled noodles with a stew of meat and vegetables.",
    meal: ["lunch", "dinner"],
    vegetarian: false,
    price: null,
    served_at: [],
    served_by_cuisine: UZ,
    source: "demo",
    translations: {
      uz: {
        name: "Lagʻmon",
        description: "Choʻzma lagʻmon xamiri, goʻsht va sabzavotli qaylla bilan.",
      },
      ru: {
        name: "Лагман",
        description: "Вытянутая вручную лапша с мясом и овощами.",
      },
    },
  },
  {
    // https://en.wikipedia.org/wiki/List_of_Uzbek_dishes (Manty: steamed dumpling, usually beef, lamb or potato)
    slug: "manti",
    name: "Manti",
    description: "Large steamed dumplings filled with meat or potato.",
    meal: ["lunch", "dinner"],
    vegetarian: false,
    price: null,
    served_at: [],
    served_by_cuisine: UZ,
    source: "verified",
    translations: {
      uz: {
        name: "Manti",
        description: "Goʻsht yoki kartoshka solingan, bugʻda pishirilgan yirik chuchvara.",
      },
      ru: {
        name: "Манты",
        description: "Крупные пельмени на пару с мясной или картофельной начинкой.",
      },
    },
  },
  {
    // No source read for chuchvara: demo
    slug: "chuchvara",
    name: "Chuchvara",
    description: "Small boiled dumplings with meat, served in broth.",
    meal: ["lunch", "dinner"],
    vegetarian: false,
    price: null,
    served_at: [],
    served_by_cuisine: UZ,
    source: "demo",
    translations: {
      uz: {
        name: "Chuchvara",
        description: "Goʻshtli mayda chuchvaralar, shoʻrvada beriladi.",
      },
      ru: {
        name: "Чучвара",
        description: "Маленькие варёные пельмени с мясом, подаются в бульоне.",
      },
    },
  },
  {
    // https://en.wikipedia.org/wiki/List_of_Uzbek_dishes (Naryn) and
    // https://eurasia.travel/uzbekistan/fergana-valley/culinary/ (Fergana Valley specialty)
    slug: "norin",
    name: "Norin",
    description: "Fresh hand-rolled noodles with thinly sliced meat, a Fergana Valley classic.",
    meal: ["lunch", "dinner"],
    vegetarian: false,
    price: null,
    served_at: [],
    served_by_cuisine: UZ,
    source: "verified",
    translations: {
      uz: {
        name: "Norin",
        description:
          "Qoʻlda yoyilgan yupqa xamir va mayda toʻgʻralgan goʻshtdan tayyorlanadigan Fargʻona vodiysi taomi.",
      },
      ru: {
        name: "Нарын",
        description:
          "Тонко раскатанная вручную лапша с нарезанным мясом, классика Ферганской долины.",
      },
    },
  },
  {
    // https://en.wikipedia.org/wiki/Mastava
    slug: "mastava",
    name: "Mastava",
    description: "Rice and vegetable soup with meat, sometimes called liquid pilaf.",
    meal: ["lunch"],
    vegetarian: false,
    price: null,
    served_at: [],
    served_by_cuisine: UZ,
    source: "verified",
    translations: {
      uz: {
        name: "Mastava",
        description: "Goʻsht, guruch va sabzavotli shoʻrva, baʻzan suyuq osh deb ataladi.",
      },
      ru: {
        name: "Мастава",
        description: "Суп из риса, мяса и овощей, который иногда называют жидким пловом.",
      },
    },
  },
  {
    // Demo: no source read names Namangan bread (Wikipedia only covers obi non in general)
    slug: "namangan-non",
    name: "Namangan non",
    description: "Round flatbread baked in a tandir oven, eaten with every meal.",
    meal: ["lunch", "dinner"],
    vegetarian: true,
    price: null,
    served_at: [],
    served_by_cuisine: UZ,
    source: "demo",
    translations: {
      uz: {
        name: "Namangan noni",
        description: "Tandirda pishiriladigan yumaloq non, har bir dasturxonda boʻladi.",
      },
      ru: {
        name: "Наманганская лепёшка",
        description: "Круглая лепёшка из тандыра, которую подают к любой трапезе.",
      },
    },
  },
  {
    // Demo: the Lonely Planet page could not be fetched (403), so chalop was not read from a source
    slug: "chalop",
    name: "Chalop",
    description: "Cold soup of chopped vegetables and herbs in katyk, a fermented milk drink.",
    meal: ["lunch"],
    vegetarian: true,
    price: null,
    served_at: [],
    served_by_cuisine: UZ,
    source: "demo",
    translations: {
      uz: {
        name: "Chalop",
        description:
          "Mayda toʻgʻralgan sabzavot va koʻkatlardan qatiqda tayyorlanadigan sovuq shoʻrva.",
      },
      ru: {
        name: "Чалоп",
        description: "Холодный суп из рубленых овощей и зелени на катыке, кисломолочном напитке.",
      },
    },
  },
  {
    // https://en.wikipedia.org/wiki/Sumalak (germinated wheat paste for Nowruz, spring only so lunch only)
    // Seasonal: cooked only around Nowruz in March, so no restaurant is assumed to have it by
    // cuisine. With no `served_by_cuisine` the planner reports it as not available.
    slug: "sumalak",
    name: "Sumalak",
    description: "Sweet paste of germinated wheat, cooked for Nowruz in spring.",
    meal: ["lunch"],
    vegetarian: true,
    price: null,
    served_at: [],
    served_by_cuisine: [],
    source: "verified",
    translations: {
      uz: {
        name: "Sumalak",
        description:
          "Navroʻzda bahorda pishiriladigan undirilgan bugʻdoydan tayyorlangan shirin taom.",
      },
      ru: {
        name: "Сумаляк",
        description: "Сладкая паста из проросшей пшеницы, которую варят весной к Наврузу.",
      },
    },
  },
];

// Babur Park from OpenStreetMap (Nominatim, "Babur Park Namangan"): way 399917916, "Bobur bog'i",
// https://www.openstreetmap.org/way/399917916 at lat 40.9967872, lon 71.6717447
const BABUR_PARK: CityEvent["location"] = { type: "Point", coordinates: [71.6717447, 40.9967872] };

// The festival has no startTime, so it is a flexible visit. Only the evening concerts are timed.
// Fashion week and the photo walk are on "Festival grounds", which has no verified point, so they stay as they are.
export const eventTimes: Record<string, Pick<CityEvent, "location" | "startTime" | "minutes">> = {
  "flower-festival-2026": { location: BABUR_PARK, minutes: 120 },
  "evening-concerts-2026": { location: BABUR_PARK, startTime: "19:00", minutes: 90 },
};

// Sight picks are added once the sights API lands. insertMissing only fills missing fields,
// so changing `picks` later needs a direct $set.
export const templates: TemplateDoc[] = [
  {
    slug: "taste-of-namangan",
    title: "Taste of Namangan",
    description:
      "Two relaxed days with plov, somsa, kabob and shashlik, the dishes people come here for.",
    rank: 1,
    festival: false,
    picks: [
      { kind: "dish", slug: "wedding-plov" },
      { kind: "dish", slug: "tandir-somsa" },
      { kind: "dish", slug: "kazan-kabob" },
      { kind: "dish", slug: "shashlik" },
    ],
    prefs: { days: 2, interests: ["food"] },
    translations: {
      uz: {
        title: "Namangan mazalari",
        description:
          "Ikki kunlik sayohat: osh, somsa, kabob va shashlik, odamlar bu yerga aynan shular uchun keladi.",
      },
      ru: {
        title: "Вкусы Намангана",
        description: "Два дня с пловом, самсой, кабобом и шашлыком, ради которых сюда приезжают.",
      },
    },
  },
  {
    slug: "family-with-kids",
    title: "Family with kids",
    description: "A gentle day with a big plate of plov and plenty of time to rest.",
    rank: 2,
    festival: false,
    picks: [{ kind: "dish", slug: "wedding-plov" }],
    prefs: { withKids: true, pace: "relaxed" },
    translations: {
      uz: {
        title: "Bolalar bilan oila",
        description: "Katta likopda osh va dam olishga yetarli vaqt bilan sokin kun.",
      },
      ru: {
        title: "Семья с детьми",
        description: "Спокойный день с большой тарелкой плова и временем для отдыха.",
      },
    },
  },
  {
    slug: "easy-pace",
    title: "Easy pace",
    description: "Short walks, long rests and a warm tandir somsa. No rushing.",
    rank: 3,
    festival: false,
    picks: [{ kind: "dish", slug: "tandir-somsa" }],
    prefs: { pace: "relaxed", withElders: true },
    translations: {
      uz: {
        title: "Shoshilmay sayr",
        description: "Qisqa sayrlar, uzoq dam olish va issiq tandir somsa. Shoshilish yoʻq.",
      },
      ru: {
        title: "Неспешная прогулка",
        description: "Короткие прогулки, долгий отдых и горячая тандырная самса. Без спешки.",
      },
    },
  },
  {
    slug: "festival-day",
    title: "Festival day",
    description: "One day at the Flower Festival, with time to enjoy the crowds and the colours.",
    rank: 4,
    festival: true,
    picks: [{ kind: "event", slug: "flower-festival-2026" }],
    prefs: { days: 1, interests: ["festival"] },
    translations: {
      uz: {
        title: "Bayram kuni",
        description: "Gul bayramida bir kun: olomon va ranglardan zavqlanish uchun yetarli vaqt.",
      },
      ru: {
        title: "День праздника",
        description: "Один день на празднике цветов, с временем насладиться толпой и красками.",
      },
    },
  },
];
