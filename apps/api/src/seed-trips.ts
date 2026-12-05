import type { CityEvent } from "@namgo/shared";
import type { DishDoc, TemplateDoc } from "./i18n.ts";
import type { SightDoc } from "./sights.ts";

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
  // Hackathon demo events: the lights come on at dusk, the concert follows dinner
  "winter-lights-festival-2026": { location: BABUR_PARK, startTime: "17:00", minutes: 90 },
  "maqom-evenings-2026": {
    location: { type: "Point", coordinates: [71.676425, 41.0008878] },
    startTime: "19:30",
    minutes: 90,
  },
};

// Sight picks are added once the sights API lands. insertMissing only fills missing fields,
// so changing `picks` later needs a direct $set.
export const templates: TemplateDoc[] = [
  {
    slug: "taste-of-namangan",
    title: "Taste of Namangan",
    description: "Two days with plov, somsa, kabob and shashlik, the dishes people come here for.",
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
  // Hackathon demo: sights in the centre, all within a short walk of each other
  {
    slug: "city-sights",
    title: "Sights of Namangan",
    description: "Old madrasahs, a mausoleum and a mosque in the centre, with plov for lunch.",
    rank: 0,
    festival: false,
    picks: [
      { kind: "sight", slug: "mulla-kyrgyz-madrasah" },
      { kind: "sight", slug: "khoja-amin-kabri-mausoleum" },
      { kind: "sight", slug: "ota-valikhon-tura-mosque" },
      { kind: "sight", slug: "navoi-music-drama-theatre" },
      { kind: "dish", slug: "wedding-plov" },
    ],
    prefs: { days: 1, interests: ["history", "photos"] },
    translations: {
      uz: {
        title: "Namangan diqqatga sazovor joylari",
        description: "Markazdagi madrasalar, maqbara va masjid, tushlikka esa osh.",
      },
      ru: {
        title: "Достопримечательности Намангана",
        description: "Старые медресе, мавзолей и мечеть в центре, а на обед плов.",
      },
    },
  },
  {
    slug: "winter-lights-evening",
    title: "Festival and concert",
    description:
      "A morning of sights, the Winter Lights Festival, then maqom music at the theatre.",
    rank: 1,
    festival: true,
    picks: [
      { kind: "sight", slug: "mulla-kyrgyz-madrasah" },
      { kind: "sight", slug: "khoja-amin-kabri-mausoleum" },
      { kind: "event", slug: "winter-lights-festival-2026" },
      { kind: "event", slug: "maqom-evenings-2026" },
      { kind: "dish", slug: "shashlik" },
    ],
    prefs: { days: 1, interests: ["festival", "history"] },
    translations: {
      uz: {
        title: "Festival va konsert",
        description:
          "Ertalab tarixiy joylar, soʻng Qishki chiroqlar festivali va teatrda maqom kechasi.",
      },
      ru: {
        title: "Фестиваль и концерт",
        description:
          "Утром достопримечательности, затем Фестиваль зимних огней и вечер макома в театре.",
      },
    },
  },
  // Hackathon demo: a day out to the mountains, lakes and villages north of the city
  {
    slug: "mountains-and-lakes",
    title: "Mountains and lakes",
    description: "Two days out of town: Chortoq springs, Baliqkoʻl, Kosonsoy and Nanay village.",
    rank: 2,
    festival: false,
    picks: [
      { kind: "sight", slug: "chortoq-sanatorium" },
      { kind: "sight", slug: "baliqkol-lake" },
      { kind: "sight", slug: "kosonsoy-mountains" },
      { kind: "sight", slug: "nanay-village" },
    ],
    prefs: { days: 2, interests: ["nature", "photos"] },
    translations: {
      uz: {
        title: "Togʻlar va koʻllar",
        description:
          "Shahardan tashqarida ikki kun: Chortoq buloqlari, Baliqkoʻl, Kosonsoy va Nanay.",
      },
      ru: {
        title: "Горы и озёра",
        description: "Два дня за городом: источники Чартака, Балыккуль, Касансай и кишлак Нанай.",
      },
    },
  },
];

// Hackathon demo: places the team asked for that the researched sights list doesn't have yet.
// source_type "user_input" marks them as not researched. Baliqkoʻl's pin is approximate
const created = new Date("2026-12-05T00:00:00Z");
export const demoSights: SightDoc[] = [
  {
    slug: "kosonsoy-mountains",
    name: "Kosonsoy",
    description:
      "A district town in the foothills north-west of Namangan, on the Kosonsoy river, with orchards and mountain views.",
    translations: {
      uz: {
        name: "Kosonsoy",
        description:
          "Namangandan shimoli-gʻarbda, Kosonsoy daryosi boʻyidagi togʻ etagidagi shaharcha: bogʻlar va togʻ manzaralari.",
      },
      ru: {
        name: "Касансай",
        description:
          "Районный городок в предгорьях к северо-западу от Намангана, на реке Касансай: сады и виды на горы.",
      },
    },
    category: "nature",
    tags: ["mountains", "river", "orchards"],
    city: "Kosonsoy",
    district: "Kosonsoy",
    region: "Namangan Region",
    address: null,
    location: { type: "Point", coordinates: [71.55, 41.25] },
    location_precise: false,
    opening_hours: null,
    entry_fee: "Free",
    sources: ["https://en.wikipedia.org/wiki/Kosonsoy_District"],
    status: "active",
    source_type: "user_input",
    created_at: created,
    updated_at: created,
  },
  {
    slug: "baliqkol-lake",
    name: "Baliqkoʻl",
    description: "A quiet lake in the hills, a place for a picnic and a walk by the water.",
    translations: {
      uz: {
        name: "Baliqkoʻl",
        description: "Tepaliklar orasidagi sokin koʻl: piknik va suv boʻyida sayr uchun joy.",
      },
      ru: {
        name: "Балыккуль",
        description: "Тихое озеро среди холмов: место для пикника и прогулки у воды.",
      },
    },
    category: "nature",
    tags: ["lake", "picnic"],
    city: "Namangan",
    district: null,
    region: "Namangan Region",
    address: null,
    location: { type: "Point", coordinates: [71.79, 41.09] },
    location_precise: false,
    opening_hours: null,
    entry_fee: "Free",
    sources: [],
    status: "active",
    source_type: "user_input",
    created_at: created,
    updated_at: created,
  },
];
