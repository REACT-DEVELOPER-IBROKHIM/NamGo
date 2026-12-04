import type { AssistantReply } from "@namgo/shared";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  EMERGENCY_CONTACTS,
  FARES,
  type Fare,
  INTENT_KEYWORDS,
  type Keywords,
  PRODUCTS,
  type Product,
  REPORT_CONTACTS,
} from "./data";

type Strings = Dictionary["guide"];

// Lowercase words without apostrophes, so "Qoʻqon", "qo'qon" and "qoqon" all read the same
const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/['ʻʼ‘’`]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const matches = (text: string[], keywords: Keywords) =>
  keywords.some((k) => text.some((w) => (k.length <= 3 ? w === k : w.startsWith(k))));

const find = <T extends { keywords: Keywords }>(items: T[], text: string[]) =>
  items.find((item) => matches(text, item.keywords));

type PriceReply = { title: string; text: string; tips: string[] };

const priceReply = (item: Fare | Product, reply: PriceReply, t: Strings) => ({
  text: reply.text,
  card: {
    kind: "price" as const,
    title: reply.title,
    min: item.min,
    max: item.max,
    unit: t.units[item.unit],
    tips: reply.tips,
    source: item.source,
  },
});

/**
 * Rule-based stand-in for the LLM guide (Context.md, section 5.10).
 * Order matters: safety first, then fares, then prices, then small talk
 */
export function respond(input: string, withPhoto: boolean, t: Strings): AssistantReply {
  const text = words(input);
  const r = t.replies;

  if (matches(text, INTENT_KEYWORDS.emergency)) {
    return {
      text: r.emergency,
      card: { kind: "contacts", title: t.contacts.title, contacts: EMERGENCY_CONTACTS(t.contacts) },
      suggestions: [t.suggestions.report],
    };
  }

  if (matches(text, INTENT_KEYWORDS.report)) {
    return {
      text: r.report,
      card: { kind: "contacts", title: t.contacts.title, contacts: REPORT_CONTACTS(t.contacts) },
      suggestions: [t.suggestions.taxiCity, t.suggestions.emergency],
    };
  }

  const fare = find(FARES, text);
  if (fare) {
    return {
      ...priceReply(fare, { title: t.fares[fare.id], text: r.fare, tips: t.fareTips }, t),
      suggestions: [t.suggestions.report, t.suggestions.plov],
    };
  }
  if (matches(text, INTENT_KEYWORDS.taxi)) {
    return {
      text: r.fareWhere,
      suggestions: [t.suggestions.taxiTashkent, t.suggestions.taxiAirport, t.suggestions.taxiCity],
    };
  }

  const product = find(PRODUCTS, text);
  if (product) {
    return {
      ...priceReply(
        product,
        { title: t.products[product.id], text: r.product, tips: t.productTips },
        t,
      ),
      // Never suggest the item just answered
      suggestions: [
        product.id === "melon" ? t.suggestions.plov : t.suggestions.melon,
        t.suggestions.report,
      ],
    };
  }
  if (withPhoto || matches(text, INTENT_KEYWORDS.price)) {
    return {
      text: withPhoto ? r.photo : r.productWhich,
      suggestions: [t.suggestions.plov, t.suggestions.melon, t.suggestions.flowers],
    };
  }

  const starters = [t.suggestions.taxiTashkent, t.suggestions.plov, t.suggestions.report];
  if (matches(text, INTENT_KEYWORDS.greeting)) return { text: r.greeting, suggestions: starters };
  if (matches(text, INTENT_KEYWORDS.help)) return { text: r.help, suggestions: starters };
  return { text: r.unknown, suggestions: starters };
}
