import type Anthropic from "@anthropic-ai/sdk";
import type { AssistantCard, DataSource, Locale } from "@namgo/shared";
import type { Db } from "mongodb";
import { localize, type Translatable } from "./i18n.ts";

type Price = {
  slug: string;
  kind: "fare" | "product";
  title: string;
  /** What one price buys, ready to show: "per seat" */
  unit: string;
  min: number;
  max: number;
  source: DataSource;
};

const TOPICS = ["emergency", "report"] as const;
type Topic = (typeof TOPICS)[number];

type ContactEntry = {
  slug: string;
  topic: Topic;
  /** Order on the card, 1 first */
  rank: number;
  name: string;
  phone: string;
  note?: string;
};

export type PriceDoc = Translatable<Price, "title" | "unit">;
export type ContactDoc = Translatable<ContactEntry, "name" | "note">;

/** What a tool hands back: text for the model, and the card the visitor sees */
export type ToolOutcome = {
  content: string;
  isError?: boolean;
  card?: AssistantCard;
};

const COPY: Record<Locale, { fareTips: string[]; productTips: string[]; contactsTitle: string }> = {
  en: {
    fareTips: [
      "Agree on the price before the ride starts.",
      "A shared taxi charges per seat; buying all four seats gets you a private car.",
    ],
    productTips: ["Bargaining at the bazaar is normal: start lower and smile."],
    contactsTitle: "Who to contact",
  },
  uz: {
    fareTips: [
      "Narxni yoʻlga chiqishdan oldin kelishib oling.",
      "Yoʻlovchi taksi har bir oʻrin uchun haq oladi; toʻrttala oʻrinni olsangiz, mashina faqat sizniki boʻladi.",
    ],
    productTips: ["Bozorda savdolashish odatiy hol: pastroq narxdan boshlang va jilmaying."],
    contactsTitle: "Kimga murojaat qilish kerak",
  },
  ru: {
    fareTips: [
      "Договоритесь о цене до начала поездки.",
      "Попутное такси берёт плату за место; если выкупить все четыре, машина будет только вашей.",
    ],
    productTips: ["Торговаться на базаре нормально: начните ниже и улыбайтесь."],
    contactsTitle: "Куда обратиться",
  },
};

const failed = (content: string): ToolOutcome => ({ content, isError: true });

const CARD_LANGUAGES = ["en", "uz", "ru"] as const satisfies readonly Locale[];
const isCardLanguage = (value: unknown): value is Locale =>
  CARD_LANGUAGES.includes(value as Locale);

// One string input limited to known values, so the model can't ask for something we don't have,
// plus the language the card is shown in: the visitor's, which may not be the app's
const tool = (
  name: string,
  description: string,
  input: string,
  values: readonly string[],
  hint: string,
): Anthropic.Tool => ({
  name,
  description,
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      [input]: { type: "string", enum: values, description: hint },
      language: {
        type: "string",
        enum: CARD_LANGUAGES,
        description:
          "The language the visitor writes in, for the card. If it's none of these, the one they most likely read: Russian for most languages of the former Soviet Union, otherwise English.",
      },
    },
    required: [input, "language"],
    additionalProperties: false,
  },
});

// Listed in English whatever the reply language, so the tool list stays identical and caches
const listing = (docs: PriceDoc[]) => docs.map((d) => `${d.slug}: ${d.title}`).join("; ");

/** The Guide's tools over the current data, and a runner that answers their calls */
export async function loadGuideTools(db: Db, locale: Locale) {
  const prices = await db
    .collection<PriceDoc>("prices")
    .find({}, { projection: { _id: 0 } })
    .sort({ slug: 1 })
    .toArray();
  const fares = prices.filter((p) => p.kind === "fare");
  const products = prices.filter((p) => p.kind === "product");

  const tools: Anthropic.Tool[] = [
    // A tool with nothing to offer is left out: the API rejects an empty enum
    ...(fares.length
      ? [
          tool(
            "get_fare_range",
            "Usual taxi fare range in so'm. Intercity routes all end in Namangan, so a fare from a city is that city to Namangan.",
            "route",
            fares.map((f) => f.slug),
            `The route. ${listing(fares)}`,
          ),
        ]
      : []),
    ...(products.length
      ? [
          tool(
            "get_price_range",
            "Usual price range of a product or dish at Namangan markets and shops, in so'm.",
            "item",
            products.map((p) => p.slug),
            `The product. ${listing(products)}`,
          ),
        ]
      : []),
    tool(
      "get_contacts",
      "Who to call, with phone numbers, for an emergency or to report a problem (cheated, robbed, threatened).",
      "topic",
      TOPICS,
      "emergency: someone is hurt or in danger. report: fraud, theft, a bad driver or seller.",
    ),
  ];

  const priceOutcome = (doc: PriceDoc | undefined, language: Locale): ToolOutcome => {
    if (!doc) return failed("Unknown value. Tell the visitor you don't have that price yet.");
    const { title, unit, min, max, source, kind } = localize<Price>(doc, language);
    const tips = kind === "fare" ? COPY[language].fareTips : COPY[language].productTips;
    return {
      content: JSON.stringify({
        title,
        min,
        max,
        currency: "so'm",
        unit,
        source,
        tips,
      }),
      card: { kind: "price", title, min, max, unit, tips, source },
    };
  };

  const contactsOutcome = async (topic: Topic, language: Locale): Promise<ToolOutcome> => {
    const docs = await db
      .collection<ContactDoc>("contacts")
      .find({ topic }, { projection: { _id: 0 } })
      .sort({ rank: 1 })
      .toArray();
    if (!docs.length) return failed("No contacts found for this topic.");
    const contacts = docs.map((doc) => {
      const { name, phone, note } = localize<ContactEntry>(doc, language);
      return note ? { name, phone, note } : { name, phone };
    });
    return {
      content: JSON.stringify(contacts),
      card: { kind: "contacts", title: COPY[language].contactsTitle, contacts },
    };
  };

  // Inputs are checked again: strict schemas are a guarantee from the API, not from this code
  const run = async (name: string, input: unknown): Promise<ToolOutcome> => {
    const args = (typeof input === "object" && input !== null ? input : {}) as Record<
      string,
      unknown
    >;
    // A call without a known language shows the card in the app's
    const language = isCardLanguage(args.language) ? args.language : locale;
    switch (name) {
      case "get_fare_range":
        return priceOutcome(
          fares.find((f) => f.slug === args.route),
          language,
        );
      case "get_price_range":
        return priceOutcome(
          products.find((p) => p.slug === args.item),
          language,
        );
      case "get_contacts":
        return TOPICS.includes(args.topic as Topic)
          ? contactsOutcome(args.topic as Topic, language)
          : failed("Unknown topic.");
      default:
        return failed(`Unknown tool: ${name}`);
    }
  };

  return { tools, run };
}
