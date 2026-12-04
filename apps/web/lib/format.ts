// UTC so a date-only string never shifts a day with the server's time zone
const monthDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** "May 24 – Jul 12", or "May 24" for a one-day event */
export const formatDateRange = (start: string, end: string) =>
  monthDay.formatRange(new Date(start), new Date(end));
