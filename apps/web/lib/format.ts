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

const formatters = (options: Intl.DateTimeFormatOptions) =>
  Object.fromEntries(
    LOCALES.map((locale) => [
      locale,
      new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }),
    ]),
  ) as Record<Locale, Intl.DateTimeFormat>;

const shortWeekday = formatters({ weekday: "short" });
const shortMonth = formatters({ month: "short" });
const longDay = formatters({ weekday: "long", month: "long", day: "numeric" });

/**
 * A festival day's labels: "Thu", 4, "Jun" for its chip and "Thursday, June 4" for its heading.
 * Formatted on the server only: browsers ship less locale data (Chrome writes Uzbek months as "M06")
 */
export const festivalDay = (date: string, locale: Locale) => {
  const d = new Date(date);
  return {
    date,
    weekday: shortWeekday[locale].format(d),
    day: d.getUTCDate(),
    month: shortMonth[locale].format(d),
    long: longDay[locale].format(d),
  };
};

export type FestivalDay = ReturnType<typeof festivalDay>;
