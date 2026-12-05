import type { EventCategory } from "@namgo/shared";
import type { AgendaItemDoc } from "./i18n.ts";

type Text = [en: string, uz: string, ru: string];

// Shared by many slots, so each is translated once
const VENUES = {
  mainStage: ["Babur Park, main stage", "Bobur bogʻi, asosiy sahna", "Парк Бабура, главная сцена"],
  park: ["Babur Park", "Bobur bogʻi", "Парк Бабура"],
  grounds: ["Festival grounds", "Festival maydoni", "Территория фестиваля"],
  streets: ["City streets", "Shahar koʻchalari", "Улицы города"],
  openStage: ["Open-air stage", "Ochiq sahna", "Открытая сцена"],
  pavilion: ["Exhibition pavilion", "Koʻrgazma pavilyoni", "Выставочный павильон"],
  stadium: ["Markaziy Stadium", "Markaziy stadion", "Центральный стадион"],
  foodCourt: ["Food court", "Taomlar maydoni", "Фуд-корт"],
} satisfies Record<string, Text>;

type Venue = keyof typeof VENUES;

function slot(
  date: string,
  start: string,
  end: string | undefined,
  category: EventCategory,
  venue: Venue,
  [title, uz, ru]: Text,
): AgendaItemDoc {
  const [venueEn, venueUz, venueRu] = VENUES[venue];
  return {
    slug: `flower-festival-2026-${date}-${start.replace(":", "")}`,
    eventSlug: "flower-festival-2026",
    date,
    start,
    ...(end && { end }),
    title,
    venue: venueEn,
    category,
    source: "demo",
    translations: { uz: { title: uz, venue: venueUz }, ru: { title: ru, venue: venueRu } },
  };
}

// Demo program for the flower festival. The days line up with its sub-events in seed.ts
export const agenda: AgendaItemDoc[] = [
  // Opening day
  slot("2026-05-24", "09:00", "10:00", "festival", "mainStage", [
    "Opening ceremony",
    "Ochilish marosimi",
    "Церемония открытия",
  ]),
  slot("2026-05-24", "11:00", "13:00", "other", "streets", [
    "Opening car parade",
    "Ochilish avtoparadi",
    "Открывающий автопарад",
  ]),
  slot("2026-05-24", "14:00", undefined, "exhibition", "grounds", [
    "Flower compositions open",
    "Gul kompozitsiyalari ochiladi",
    "Открытие цветочных композиций",
  ]),
  slot("2026-05-24", "17:00", "19:00", "concert", "openStage", [
    "Folk ensembles",
    "Xalq ansambllari",
    "Народные ансамбли",
  ]),
  slot("2026-05-24", "21:00", "21:30", "festival", "park", [
    "Fireworks",
    "Mushakbozlik",
    "Фейерверк",
  ]),
  slot("2026-05-25", "10:00", "12:00", "exhibition", "pavilion", [
    "Gardeners' masterclass",
    "Bogʻbonlar mahorat darsi",
    "Мастер-класс садоводов",
  ]),
  slot("2026-05-25", "12:30", "14:30", "other", "park", [
    "Children's drawing contest",
    "Bolalar rasm tanlovi",
    "Детский конкурс рисунков",
  ]),
  slot("2026-05-25", "16:00", "18:00", "sport", "stadium", [
    "Kurash tournament",
    "Kurash musobaqasi",
    "Турнир по курашу",
  ]),
  slot("2026-05-25", "19:00", "21:00", "concert", "openStage", [
    "Maqom music evening",
    "Maqom kechasi",
    "Вечер макома",
  ]),
  slot("2026-05-30", "09:00", "14:00", "food", "grounds", [
    "Flower and seedling market",
    "Gul va koʻchat bozori",
    "Ярмарка цветов и саженцев",
  ]),
  slot("2026-05-30", "15:00", "18:00", "exhibition", "pavilion", [
    "Crafts fair: Chust knives and doʻppi",
    "Hunarmandlar yarmarkasi: Chust pichogʻi va doʻppi",
    "Ярмарка ремёсел: чустские ножи и тюбетейки",
  ]),
  slot("2026-05-30", "18:30", "20:30", "concert", "openStage", [
    "Dance ensembles",
    "Raqs ansambllari",
    "Танцевальные ансамбли",
  ]),
  // Children's Day, and the evening concerts begin
  slot("2026-06-01", "10:00", "11:30", "other", "streets", [
    "Children's parade",
    "Bolalar paradi",
    "Детский парад",
  ]),
  slot("2026-06-01", "13:00", "14:00", "other", "openStage", [
    "Puppet theatre",
    "Qoʻgʻirchoq teatri",
    "Кукольный театр",
  ]),
  slot("2026-06-01", "19:30", "22:00", "concert", "mainStage", [
    "Evening concert: pop stars",
    "Kechki konsert: estrada yulduzlari",
    "Вечерний концерт: звёзды эстрады",
  ]),
  // Fashion week
  slot("2026-06-08", "11:00", "17:00", "exhibition", "pavilion", [
    "Atlas and adras textiles",
    "Atlas va adras matolari",
    "Ткани атлас и адрас",
  ]),
  slot("2026-06-08", "17:00", "18:00", "exhibition", "grounds", [
    "Fashion week opening",
    "Moda haftaligi ochilishi",
    "Открытие недели моды",
  ]),
  slot("2026-06-08", "19:30", "21:00", "exhibition", "mainStage", [
    "Runway: young designers",
    "Podium: yosh dizaynerlar",
    "Показ: молодые дизайнеры",
  ]),
  slot("2026-06-13", "10:00", "13:00", "food", "foodCourt", [
    "Plov cook-off",
    "Osh pazandalari bellashuvi",
    "Конкурс пловщиков",
  ]),
  slot("2026-06-13", "15:00", "18:00", "sport", "stadium", [
    "Traditional games",
    "Milliy oʻyinlar",
    "Национальные игры",
  ]),
  slot("2026-06-13", "20:00", "22:00", "concert", "mainStage", [
    "Evening concert: folk night",
    "Kechki konsert: xalq kechasi",
    "Вечерний концерт: народный вечер",
  ]),
  // Photo walk weekend
  slot("2026-06-20", "06:30", "08:30", "other", "grounds", [
    "Sunrise photo walk",
    "Tonggi fotosayr",
    "Фотопрогулка на рассвете",
  ]),
  slot("2026-06-20", "11:00", "18:00", "exhibition", "pavilion", [
    "Photo exhibition: City of Flowers",
    "Fotokoʻrgazma: Gullar shahri",
    "Фотовыставка «Город цветов»",
  ]),
  slot("2026-06-20", "19:30", "22:00", "concert", "mainStage", [
    "Evening concert: jazz",
    "Kechki konsert: jaz",
    "Вечерний концерт: джаз",
  ]),
  // Closing day
  slot("2026-07-12", "10:00", "12:00", "festival", "mainStage", [
    "Best composition awards",
    "Eng yaxshi kompozitsiya taqdirlanishi",
    "Награждение лучших композиций",
  ]),
  slot("2026-07-12", "18:00", "21:00", "concert", "mainStage", [
    "Closing concert",
    "Yopilish konserti",
    "Заключительный концерт",
  ]),
  slot("2026-07-12", "21:30", "22:00", "festival", "park", [
    "Closing fireworks",
    "Yopilish mushakbozligi",
    "Финальный фейерверк",
  ]),
];
