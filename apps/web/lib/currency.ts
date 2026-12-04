import type { Locale } from "./i18n/config";

/** UZS per one unit of `code`, and how much that moved since the previous rate */
export type ExchangeRate = { code: string; rate: number; diff: number };
export type ExchangeRates = { date: string; rates: ExchangeRate[] };

export const HOME_CURRENCY = "UZS";

// Notes in circulation, so the cheat sheet matches what's actually in a wallet
export const BANKNOTES = [5_000, 10_000, 20_000, 50_000, 100_000, 200_000];

// Nobody prices in tiyin, so so'm shows whole; others follow ISO (yen and won have no decimals)
const fractionDigits = (code: string) =>
  code === HOME_CURRENCY
    ? 0
    : Math.min(
        2,
        new Intl.NumberFormat("en", { style: "currency", currency: code }).resolvedOptions()
          .maximumFractionDigits ?? 2,
      );

export const roundFor = (value: number, code: string) => {
  const factor = 10 ** fractionDigits(code);
  return Math.round(value * factor) / factor;
};

export const formatAmount = (value: number, code: string, locale: Locale) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: fractionDigits(code) }).format(value);

export const currencyName = (code: string, locale: Locale) =>
  new Intl.DisplayNames(locale, { type: "currency" }).of(code) ?? code;

/** Converts between so'm and `rate.code` in the given direction */
export const convert = (amount: number, rate: number, toForeign: boolean) =>
  toForeign ? amount / rate : amount * rate;

const separator = (locale: Locale, type: "decimal" | "group") =>
  new Intl.NumberFormat(locale).formatToParts(1234.5).find((p) => p.type === type)?.value ?? "";

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A group separator only counts before 3+ digits: English "1,205" is 1205, but "12,5" from a comma keypad is 12.5
const clean = (text: string, locale: Locale) =>
  text
    .replace(new RegExp(`${escapeRegExp(separator(locale, "group"))}(?=\\d{3})`, "g"), "")
    .replace(/[^\d.,]/g, "");

/** Reads what was typed, accepting either "." or "," as the decimal point */
export function parseAmount(text: string, locale: Locale): number {
  const value = Number.parseFloat(clean(text, locale).replace(",", "."));
  return Number.isFinite(value) ? value : 0;
}

/** Regroups digits as they're typed ("1205703" → "1 205 703") and keeps one decimal point */
export function formatInput(text: string, code: string, locale: Locale): string {
  const [whole = "", ...rest] = clean(text, locale).split(/[.,]/);
  // 12 digits keeps Number exact and the field readable
  const digits = whole.replace(/^0+(?=\d)/, "").slice(0, 12);
  const grouped = digits ? new Intl.NumberFormat(locale).format(Number(digits)) : "";
  const maxFraction = fractionDigits(code);
  if (rest.length === 0 || maxFraction === 0) return grouped;
  return `${grouped || "0"}${separator(locale, "decimal")}${rest.join("").slice(0, maxFraction)}`;
}
