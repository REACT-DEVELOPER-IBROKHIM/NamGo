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
