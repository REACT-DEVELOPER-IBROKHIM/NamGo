import "server-only";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date in Namangan (YYYY-MM-DD). DEMO_TODAY overrides it so the demo can show the festival live. */
export function today(): string {
  const demo = process.env.DEMO_TODAY;
  if (demo) {
    // Round-trip catches impossible dates like 2026-02-30; a typo must not silently fall back to real time
    const valid = ISO_DATE.test(demo) && new Date(demo).toISOString().slice(0, 10) === demo;
    if (!valid) throw new Error(`DEMO_TODAY must be a real date as YYYY-MM-DD, got "${demo}"`);
    return demo;
  }
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(new Date());
}

const clockTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Today (see today()) and the time in Namangan as HH:MM */
export const now = () => ({ date: today(), time: clockTime.format(new Date()) });
