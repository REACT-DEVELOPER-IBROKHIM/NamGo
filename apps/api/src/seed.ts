import { client, db } from "./db.ts";
import type { CitySpotDoc, EventDoc, PlaceDoc, TrendingDoc, TrendingPlaceDoc } from "./i18n.ts";
import { ensureIndexes } from "./indexes.ts";
import { contacts, prices } from "./seed-guide.ts";
import { program } from "./seed-program.ts";
import { demoSights, dishes, eventTimes, templates } from "./seed-trips.ts";

const places: PlaceDoc[] = [
  {
    slug: "babur-park",
    name: "Babur Park",
    description: "Shaded city park named after Zahiriddin Muhammad Babur.",
    translations: {
      uz: {
        name: "Bobur bogʻi",
        description: "Zahiriddin Muhammad Bobur nomidagi soyali shahar bogʻi.",
      },
      ru: {
        name: "Парк Бабура",
        description: "Тенистый городской парк имени Захириддина Мухаммада Бабура.",
      },
    },
  },
  {
    slug: "khoja-amin-mausoleum",
    name: "Khoja Amin Mausoleum",
    description: "Historic mausoleum known for its carved terracotta facade.",
    translations: {
      uz: {
        name: "Xoʻja Amin maqbarasi",
        description: "Oʻymakor terrakota peshtoqi bilan mashhur tarixiy maqbara.",
      },
      ru: {
        name: "Мавзолей Ходжа Амина",
        description: "Исторический мавзолей, известный резным терракотовым фасадом.",
      },
    },
  },
  {
    slug: "mulla-kirgiz-madrasah",
    name: "Mulla Kirgiz Madrasah",
    description: "Early 20th-century madrasah with a tiled portal.",
    translations: {
      uz: {
        name: "Mulla Qirgʻiz madrasasi",
        description: "XX asr boshlarida qurilgan, koshinli peshtoqli madrasa.",
      },
      ru: {
        name: "Медресе Мулла Киргиз",
        description: "Медресе начала XX века с изразцовым порталом.",
      },
    },
  },
];

// Only the festival itself is verified (Context.md §6); every other entry is demo data
const events: EventDoc[] = [
  {
    slug: "flower-festival-2026",
    title: "65th International Flower Festival",
    category: "festival",
    isFeatured: true,
    edition: 65,
    startDate: "2026-05-24",
    endDate: "2026-07-12",
    venueName: "Babur Park",
    description:
      "Namangan, the City of Flowers, has held its flower festival since 1961. The 2026 edition brought more than 150 cultural, educational and sports events to Babur Park and the surrounding area.",
    source: "verified",
    translations: {
      uz: {
        title: "65-Xalqaro gullar festivali",
        venueName: "Bobur bogʻi",
        description:
          "Gullar shahri Namanganda gullar festivali 1961-yildan beri oʻtkaziladi. 2026-yilgi festival Bobur bogʻi va uning atrofiga 150 dan ortiq madaniy, maʼrifiy va sport tadbirlarini olib keldi.",
      },
      ru: {
        title: "65-й Международный фестиваль цветов",
        venueName: "Парк Бабура",
        description:
          "Наманган, город цветов, проводит фестиваль цветов с 1961 года. В 2026 году в парке Бабура и вокруг него прошло более 150 культурных, образовательных и спортивных мероприятий.",
      },
    },
  },
  {
    slug: "opening-car-parade-2026",
    title: "Opening car parade",
    category: "other",
    isFeatured: false,
    startDate: "2026-05-24",
    endDate: "2026-05-24",
    venueName: "City streets",
    description: "Decorated cars open the festival with a parade through the city.",
    source: "demo",
    parentSlug: "flower-festival-2026",
    translations: {
      uz: {
        title: "Ochilish avtoparadi",
        venueName: "Shahar koʻchalari",
        description: "Bezatilgan avtomobillar shahar boʻylab parad bilan festivalni ochib beradi.",
      },
      ru: {
        title: "Открывающий автопарад",
        venueName: "Улицы города",
        description: "Украшенные автомобили открывают фестиваль парадом по городу.",
      },
    },
  },
  {
    slug: "evening-concerts-2026",
    title: "Evening concerts",
    category: "concert",
    isFeatured: false,
    startDate: "2026-06-01",
    endDate: "2026-07-12",
    venueName: "Babur Park",
    description: "Open-air concerts in the park after sunset.",
    source: "demo",
    parentSlug: "flower-festival-2026",
    translations: {
      uz: {
        title: "Kechki konsertlar",
        venueName: "Bobur bogʻi",
        description: "Quyosh botgandan keyin bogʻda ochiq osmon ostidagi konsertlar.",
      },
      ru: {
        title: "Вечерние концерты",
        venueName: "Парк Бабура",
        description: "Концерты под открытым небом в парке после заката.",
      },
    },
  },
  {
    slug: "fashion-week-2026",
    title: "Fashion Week 2026",
    category: "exhibition",
    isFeatured: false,
    startDate: "2026-06-08",
    endDate: "2026-06-14",
    venueName: "Festival grounds",
    description: "Designers show new collections as part of the festival program.",
    source: "demo",
    parentSlug: "flower-festival-2026",
    translations: {
      uz: {
        title: "Moda haftaligi 2026",
        venueName: "Festival maydoni",
        description:
          "Dizaynerlar festival dasturi doirasida yangi kolleksiyalarini namoyish etadi.",
      },
      ru: {
        title: "Неделя моды 2026",
        venueName: "Территория фестиваля",
        description: "Дизайнеры показывают новые коллекции в рамках программы фестиваля.",
      },
    },
  },
  {
    slug: "flower-photo-walk-2026",
    title: "Flower photo walk",
    category: "other",
    isFeatured: false,
    startDate: "2026-06-20",
    endDate: "2026-06-21",
    venueName: "Festival grounds",
    description: "A guided walk past the biggest flower compositions, camera in hand.",
    source: "demo",
    parentSlug: "flower-festival-2026",
    translations: {
      uz: {
        title: "Gullar orasida fotosayr",
        venueName: "Festival maydoni",
        description: "Eng katta gul kompozitsiyalari yonidan kamera bilan gid hamrohligidagi sayr.",
      },
      ru: {
        title: "Фотопрогулка среди цветов",
        venueName: "Территория фестиваля",
        description: "Прогулка с гидом мимо самых больших цветочных композиций, с камерой в руках.",
      },
    },
  },
  // Hackathon demo: events running now, so a trip planned today meets a festival and a concert
  {
    slug: "winter-lights-festival-2026",
    title: "Winter Lights Festival",
    category: "festival",
    isFeatured: true,
    startDate: "2026-12-01",
    endDate: "2027-01-15",
    venueName: "Babur Park",
    description:
      "Light installations, a New Year fair and hot food stalls fill Babur Park every evening.",
    source: "demo",
    translations: {
      uz: {
        title: "Qishki chiroqlar festivali",
        venueName: "Bobur bogʻi",
        description:
          "Har oqshom Bobur bogʻida chiroq inshootlari, Yangi yil yarmarkasi va issiq taomlar.",
      },
      ru: {
        title: "Фестиваль зимних огней",
        venueName: "Парк Бабура",
        description:
          "Каждый вечер в парке Бабура: световые инсталляции, новогодняя ярмарка и горячая еда.",
      },
    },
  },
  {
    slug: "maqom-evenings-2026",
    title: "Maqom music evenings",
    category: "concert",
    isFeatured: false,
    startDate: "2026-12-01",
    endDate: "2027-02-28",
    venueName: "Navoi Theatre",
    description: "Live maqom and folk music by Namangan musicians at the city theatre.",
    source: "demo",
    translations: {
      uz: {
        title: "Maqom oqshomlari",
        venueName: "Navoiy teatri",
        description: "Shahar teatrida namanganlik sozandalar ijrosida jonli maqom va xalq kuylari.",
      },
      ru: {
        title: "Вечера макома",
        venueName: "Театр Навои",
        description: "Живой маком и народная музыка от наманганских музыкантов в городском театре.",
      },
    },
  },
];

const trending: TrendingDoc[] = [
  {
    slug: "wedding-plov",
    dish: "Wedding plov",
    placeName: "Demo Plov House",
    label: "Hot this week",
    rank: 1,
    source: "demo",
    translations: {
      uz: {
        dish: "Toʻy oshi",
        placeName: "Demo Osh markazi",
        label: "Bu hafta ommabop",
      },
      ru: {
        dish: "Свадебный плов",
        placeName: "Демо Плов-хаус",
        label: "Хит недели",
      },
    },
  },
  {
    slug: "tandir-somsa",
    dish: "Tandir somsa",
    placeName: "Demo Tandir Bakery",
    label: "Most saved",
    rank: 2,
    source: "demo",
    translations: {
      uz: {
        dish: "Tandir somsa",
        placeName: "Demo Tandir novvoyxonasi",
        label: "Eng koʻp saqlangan",
      },
      ru: {
        dish: "Тандырная самса",
        placeName: "Демо Тандырная пекарня",
        label: "Чаще сохраняют",
      },
    },
  },
  {
    slug: "kazan-kabob",
    dish: "Kazan kabob",
    placeName: "Demo Kabob Yard",
    label: "Rising",
    rank: 3,
    source: "demo",
    translations: {
      uz: {
        dish: "Qozon kabob",
        placeName: "Demo Kabob hovlisi",
        label: "Ommalashmoqda",
      },
      ru: {
        dish: "Казан-кабоб",
        placeName: "Демо Кабоб-двор",
        label: "На подъёме",
      },
    },
  },
  {
    slug: "shashlik",
    dish: "Shashlik",
    placeName: "Demo Mangal",
    label: "Evening pick",
    rank: 4,
    source: "demo",
    translations: {
      uz: {
        dish: "Shashlik",
        placeName: "Demo Mangal",
        label: "Kechki tanlov",
      },
      ru: { dish: "Шашлык", placeName: "Демо Мангал", label: "Выбор вечера" },
    },
  },
  {
    slug: "moshkichiri",
    dish: "Moshkichiri",
    placeName: "Demo Moshkichiri House",
    label: "Cold-weather pick",
    // 0 puts it ahead of the others this season without renumbering them
    rank: 0,
    source: "demo",
    translations: {
      uz: { dish: "Moshkichiri", placeName: "Demo Moshkichiri markazi", label: "Sovuq kun taomi" },
      ru: { dish: "Мошкичири", placeName: "Демо Мошкичири-центр", label: "Для холодных дней" },
    },
  },
];

// Demo picks; slugs match the sights. Points come from OpenStreetMap
const trendingPlaces: TrendingPlaceDoc[] = [
  {
    slug: "afsonalar-vodiysi",
    name: "Afsonalar Vodiysi park",
    area: "Namangan city",
    label: "Busy evenings",
    rank: 1,
    source: "demo",
    location: { type: "Point", coordinates: [71.6177902, 41.0031074] },
    translations: {
      uz: { name: "Afsonalar vodiysi", area: "Namangan shahri", label: "Kechqurun gavjum" },
      ru: { name: "Парк «Афсоналар водийси»", area: "г. Наманган", label: "Оживлённо вечером" },
    },
  },
  {
    slug: "babur-park",
    name: "Babur Park",
    area: "City centre",
    label: "Hot this week",
    rank: 2,
    source: "demo",
    location: { type: "Point", coordinates: [71.6717447, 40.9967872] },
    translations: {
      uz: { name: "Bobur bogʻi", area: "Shahar markazi", label: "Bu hafta ommabop" },
      ru: { name: "Парк Бабура", area: "Центр города", label: "Хит недели" },
    },
  },
  {
    slug: "chorsu-bazaar-namangan",
    name: "Chorsu Bazaar",
    area: "City centre",
    label: "Morning favourite",
    rank: 3,
    source: "demo",
    location: { type: "Point", coordinates: [71.6794806, 41.0012365] },
    translations: {
      uz: { name: "Chorsu bozori", area: "Shahar markazi", label: "Ertalabki sevimli joy" },
      ru: { name: "Базар Чорсу", area: "Центр города", label: "Любимое место утром" },
    },
  },
  {
    slug: "mulla-kyrgyz-madrasah",
    name: "Mulla Kyrgyz Madrasah",
    area: "City centre",
    label: "Most saved",
    rank: 4,
    source: "demo",
    location: { type: "Point", coordinates: [71.6811578, 41.0025607] },
    translations: {
      uz: { name: "Mulla Qirgʻiz madrasasi", area: "Shahar markazi", label: "Eng koʻp saqlangan" },
      ru: { name: "Медресе Мулла Киргиз", area: "Центр города", label: "Чаще сохраняют" },
    },
  },
  {
    slug: "khoja-amin-kabri-mausoleum",
    name: "Khoja Amin Mausoleum",
    area: "City centre",
    label: "Rising",
    rank: 5,
    source: "demo",
    location: { type: "Point", coordinates: [71.6843936, 40.9991282] },
    translations: {
      uz: { name: "Xoʻja Amin maqbarasi", area: "Shahar markazi", label: "Ommalashmoqda" },
      ru: { name: "Мавзолей Ходжа Амина", area: "Центр города", label: "На подъёме" },
    },
  },
];

// Beyond the festival. Chust's point is the town; the dish and Afsona Land are found by name
const spots: CitySpotDoc[] = [
  {
    slug: "akhsikent",
    name: "Ancient Akhsikent",
    kind: "Ancient city",
    area: "Toʻraqoʻrgʻon",
    rank: 1,
    source: "demo",
    location: { type: "Point", coordinates: [71.4523497, 40.8867156] },
    translations: {
      uz: { name: "Qadimgi Axsikent", kind: "Qadimiy shahar", area: "Toʻraqoʻrgʻon" },
      ru: { name: "Древний Ахсикент", kind: "Древний город", area: "Туракурган" },
    },
  },
  {
    slug: "chust-knives",
    name: "Chust knives",
    kind: "Craft",
    area: "Chust",
    rank: 2,
    source: "demo",
    location: { type: "Point", coordinates: [71.24028, 40.99778] },
    translations: {
      uz: { name: "Chust pichoqlari", kind: "Hunarmandchilik", area: "Chust" },
      ru: { name: "Чустские ножи", kind: "Ремесло", area: "Чуст" },
    },
  },
  {
    slug: "chust-osh",
    name: "Chust plov",
    kind: "Local dish",
    area: "Chust",
    rank: 3,
    source: "demo",
    translations: {
      uz: { name: "Chust oshi", kind: "Mahalliy taom", area: "Chust" },
      ru: { name: "Чустский плов", kind: "Местное блюдо", area: "Чуст" },
    },
  },
  {
    slug: "afsona-land",
    name: "Afsona Land",
    kind: "Amusement park",
    area: "Namangan city",
    rank: 4,
    source: "demo",
    translations: {
      uz: { name: "Afsona Land", kind: "Attraksionlar bogʻi", area: "Namangan shahri" },
      ru: { name: "Afsona Land", kind: "Парк аттракционов", area: "г. Наманган" },
    },
  },
];

// Adds missing documents and fills fields they lack (like translations), never overwriting edited data
async function insertMissing<T extends { slug: string }>(name: string, docs: T[]) {
  for (const doc of docs) {
    // $literal keeps values that start with "$" from being read as field paths
    const fillMissing = Object.fromEntries(
      Object.entries(doc).map(([key, value]) => [
        key,
        { $ifNull: [`$${key}`, { $literal: value }] },
      ]),
    );
    await db
      .collection(name)
      .updateOne({ slug: doc.slug }, [{ $set: fillMissing }], { upsert: true });
  }
}

await insertMissing("places", places);
await insertMissing("events", events);
await insertMissing("trending", trending);
await insertMissing("program", program);
// Serves GET /events/:slug/program in one index scan, already in date and time order
await db.collection("program").createIndex({ eventSlug: 1, date: 1, startTime: 1 });
await insertMissing("trending_places", trendingPlaces);
await insertMissing("city_spots", spots);
await insertMissing("dishes", dishes);
await insertMissing("trip_templates", templates);
await insertMissing("sights", demoSights);
await insertMissing("prices", prices);
await insertMissing("contacts", contacts);
// Fills time and place fields on events that lack them, never overwriting edited data
for (const [slug, times] of Object.entries(eventTimes)) {
  const fillMissing = Object.fromEntries(
    Object.entries(times).map(([key, value]) => [
      key,
      { $ifNull: [`$${key}`, { $literal: value }] },
    ]),
  );
  await db.collection("events").updateOne({ slug }, [{ $set: fillMissing }]);
}
await ensureIndexes(db);
await client.close();
