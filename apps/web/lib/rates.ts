import "server-only";
import type { ExchangeRates } from "./currency";

// Central Bank of Uzbekistan: free, keyless, updated once a business day
const CBU_URL = "https://cbu.uz/uz/arkhiv-kursov-valyut/json/";

// Currencies visitors to Namangan are likely to carry, in chip order
const TOURIST_CURRENCIES = [
  "USD",
  "EUR",
  "RUB",
  "KZT",
  "GBP",
  "CNY",
  "TRY",
  "KRW",
  "JPY",
  "AED",
  "INR",
  "KGS",
  "TJS",
];

type CbuRow = { Ccy: string; Nominal: string; Rate: string; Diff: string; Date: string };

/** Today's official rates, or null when the bank's feed is down: the converter then stays hidden */
export async function getExchangeRates(): Promise<ExchangeRates | null> {
  try {
    const res = await fetch(CBU_URL, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as CbuRow[];
    const byCode = new Map(rows.map((row) => [row.Ccy, row]));
    const rates = TOURIST_CURRENCIES.flatMap((code) => {
      const row = byCode.get(code);
      if (!row) return [];
      // Some currencies are quoted per 10 units; store everything per 1
      const nominal = Number(row.Nominal) || 1;
      return [{ code, rate: Number(row.Rate) / nominal, diff: Number(row.Diff) / nominal }];
    });
    if (rates.length === 0) return null;
    const [day, month, year] = rows[0].Date.split(".");
    return { date: `${year}-${month}-${day}`, rates };
  } catch {
    return null;
  }
}
