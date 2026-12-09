/**
 * Display-only currency conversion. Prices are stored and agreed in naira;
 * USD/GBP/CAD figures are indicative, from rates an admin sets in the
 * Command Center (Phase 4). Phase 1 uses the sample rates below.
 */
export type DisplayCurrency = "NGN" | "USD" | "GBP" | "CAD";

export const DISPLAY_CURRENCIES: DisplayCurrency[] = ["NGN", "USD", "GBP", "CAD"];

export interface RateTable {
  /** Naira per one unit of the foreign currency. */
  ngnPer: Record<Exclude<DisplayCurrency, "NGN">, number>;
  updatedAt: string;
  isSample: boolean;
}

export const SAMPLE_RATES: RateTable = {
  ngnPer: { USD: 1550, GBP: 2050, CAD: 1120 },
  updatedAt: "2026-12-01",
  isSample: true,
};

const SYMBOL: Record<DisplayCurrency, string> = { NGN: "₦", USD: "US$", GBP: "£", CAD: "C$" };

export function convertFromNgn(amountNgn: number, to: DisplayCurrency, rates: RateTable): number {
  if (to === "NGN") return amountNgn;
  const rate = rates.ngnPer[to];
  if (!rate || rate <= 0) throw new Error(`No rate for ${to}`);
  return amountNgn / rate;
}

/** "≈ £219,512" or compact "≈ £220k". Always prefixed with ≈ because it is indicative. */
export function formatConverted(amountNgn: number, to: Exclude<DisplayCurrency, "NGN">, rates: RateTable, compact = false): string {
  const value = convertFromNgn(amountNgn, to, rates);
  const sym = SYMBOL[to];
  if (compact) {
    if (value >= 1_000_000) return `≈ ${sym}${(value / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}m`;
    if (value >= 1_000) return `≈ ${sym}${Math.round(value / 1_000)}k`;
  }
  return `≈ ${sym}${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(value)}`;
}

export function isDisplayCurrency(v: unknown): v is DisplayCurrency {
  return typeof v === "string" && (DISPLAY_CURRENCIES as string[]).includes(v);
}
