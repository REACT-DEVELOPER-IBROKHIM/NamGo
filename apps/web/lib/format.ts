import { LOCALES, type Locale } from "./i18n/config";

// UTC so a date-only string never shifts a day with the server's time zone
const monthDay = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }),
  ]),
) as Record<Locale, Intl.DateTimeFormat>;

/** "May 24 – Jul 12" / "24 мая – 12 июл." / "24-may – 12-iyl", or one date for a one-day event */
export const formatDateRange = (start: string, end: string, locale: Locale) =>
  monthDay[locale].formatRange(new Date(start), new Date(end));

/** "Dec 4" / "4 дек." / "4-dek" */
export const formatDay = (date: string, locale: Locale) => monthDay[locale].format(new Date(date));

const weekdays = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }),
  ]),
) as Record<Locale, Intl.DateTimeFormat>;

/** "Sun" / "вс" / "Yak" */
export const formatWeekday = (date: string, locale: Locale) =>
  weekdays[locale].format(new Date(date));
