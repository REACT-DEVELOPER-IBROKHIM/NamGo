import type { Contact, DataSource } from "@namgo/shared";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type Strings = Dictionary["guide"];

/**
 * Keywords match the start of a word, in any language, whatever the UI language is.
 * Stems of 3 letters or fewer must match a whole word, so "osh" (plov) never matches "toshkent"
 */
export type Keywords = string[];

export type Fare = {
  id: keyof Strings["fares"];
  keywords: Keywords;
  min: number;
  max: number;
  unit: keyof Strings["units"];
  source: DataSource;
};

export type Product = {
  id: keyof Strings["products"];
  keywords: Keywords;
  min: number;
  max: number;
  unit: keyof Strings["units"];
  source: DataSource;
};

// Demo ballparks in so'm, to be replaced by real price data (Context.md, section 5.10)
export const FARES: Fare[] = [
  {
    id: "tashkent",
    keywords: ["tashkent", "toshkent", "ташкент"],
    min: 120_000,
    max: 180_000,
    unit: "seat",
    source: "demo",
  },
  {
    id: "fergana",
    keywords: ["fergana", "fargona", "фергана", "фергане"],
    min: 50_000,
    max: 80_000,
    unit: "seat",
    source: "demo",
  },
  {
    id: "andijan",
    keywords: ["andijan", "andijon", "андижан"],
    min: 40_000,
    max: 70_000,
    unit: "seat",
    source: "demo",
  },
  {
    id: "kokand",
    keywords: ["kokand", "qoqon", "коканд"],
    min: 50_000,
    max: 80_000,
    unit: "seat",
    source: "demo",
  },
  {
    id: "airport",
    keywords: ["airport", "aeroport", "аэропорт"],
    min: 30_000,
    max: 60_000,
    unit: "ride",
    source: "demo",
  },
  {
    id: "city",
    keywords: ["city", "center", "centre", "shahar", "markaz", "город", "центр", "babur", "бабур"],
    min: 12_000,
    max: 30_000,
    unit: "ride",
    source: "demo",
  },
];

export const PRODUCTS: Product[] = [
  {
    id: "plov",
    keywords: ["plov", "pilaf", "osh", "oshni", "плов"],
    min: 35_000,
    max: 50_000,
    unit: "portion",
    source: "demo",
  },
  {
    id: "somsa",
    keywords: ["somsa", "samsa", "самса", "сомса"],
    min: 6_000,
    max: 10_000,
    unit: "piece",
    source: "demo",
  },
  {
    id: "bread",
    keywords: ["bread", "non", "nonni", "лепешк", "лепёшк", "хлеб"],
    min: 4_000,
    max: 8_000,
    unit: "piece",
    source: "demo",
  },
  {
    id: "melon",
    keywords: ["melon", "qovun", "дыня", "дыни", "дыню"],
    min: 15_000,
    max: 40_000,
    unit: "piece",
    source: "demo",
  },
  {
    id: "apples",
    keywords: ["apple", "olma", "яблок"],
    min: 12_000,
    max: 20_000,
    unit: "kg",
    source: "demo",
  },
  {
    id: "driedFruit",
    keywords: ["dried", "raisin", "mayiz", "quruq", "сухофрукт", "изюм"],
    min: 40_000,
    max: 80_000,
    unit: "kg",
    source: "demo",
  },
  {
    id: "flowers",
    keywords: ["flower", "bouquet", "gul", "gullar", "guldasta", "цвет", "букет"],
    min: 50_000,
    max: 150_000,
    unit: "bouquet",
    source: "demo",
  },
  {
    id: "doppi",
    keywords: ["doppi", "skullcap", "тюбетей", "дуппи"],
    min: 50_000,
    max: 150_000,
    unit: "piece",
    source: "demo",
  },
];

// Nationwide short numbers. Verify against an official source before launch
export const EMERGENCY_CONTACTS = (t: Strings["contacts"]): Contact[] => [
  { name: t.emergency, phone: "112", note: t.emergencyNote },
  { name: t.police, phone: "102", note: t.policeNote },
  { name: t.ambulance, phone: "103" },
  { name: t.fire, phone: "101" },
];

export const REPORT_CONTACTS = (t: Strings["contacts"]): Contact[] => [
  { name: t.police, phone: "102", note: t.policeReportNote },
  { name: t.emergency, phone: "112", note: t.emergencyNote },
];

export const INTENT_KEYWORDS = {
  emergency: [
    "emergency",
    "sos",
    "ambulance",
    "injured",
    "hurt",
    "accident",
    "fire",
    "danger",
    "favqulod",
    "jarohat",
    "yongin",
    "xavf",
    "срочно",
    "скорая",
    "скорую",
    "авари",
    "пожар",
    "травм",
    "экстренн",
    "опасн",
  ],
  report: [
    "report",
    "complain",
    "scam",
    "cheat",
    "overcharg",
    "rude",
    "stole",
    "stolen",
    "theft",
    "rob",
    "lost",
    "police",
    "shikoyat",
    "xabar",
    "aldad",
    "aldash",
    "ogirla",
    "yoqot",
    "politsiya",
    "militsiya",
    "жалоб",
    "сообщ",
    "пожаловат",
    "обман",
    "украл",
    "краж",
    "потерял",
    "полици",
  ],
  taxi: ["taxi", "cab", "ride", "fare", "taksi", "такси", "доехать", "yetib"],
  price: [
    "price",
    "cost",
    "costs",
    "much",
    "narx",
    "narxi",
    "qancha",
    "turadi",
    "сколько",
    "цена",
    "цены",
    "стоит",
    "стоимость",
  ],
  greeting: ["hi", "hello", "hey", "salom", "assalomu", "привет", "здравств", "добрый"],
  help: ["help", "what", "nima", "yordam", "помощ", "помоги", "умеешь", "что"],
} satisfies Record<string, Keywords>;
