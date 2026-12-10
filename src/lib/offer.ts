import { z } from "zod";

/**
 * Offer calculator for the distressed program. Works out the most Therizo should pay
 * for a property so that, after repairs, fees, holding and selling costs, the resale
 * still leaves the target margin. Everything it returns is an ESTIMATE.
 *
 *   resale × (1 − agent fee − target margin) − repairs × (1 + contingency) − due diligence − holding
 *   ───────────────────────────────────────────────────────────────────────────────────────────────── = max offer
 *                 1 + legal % + title % + finance rate × months / 12
 *
 * Buying fees and finance scale with the price paid, which is why they sit under the line.
 * Percentages are whole numbers (5 means 5%). Money is naira.
 */
export const assumptionsSchema = z.object({
  contingencyPct: z.coerce.number().min(0).max(100),
  legalPct: z.coerce.number().min(0).max(50),
  titlePct: z.coerce.number().min(0).max(50),
  dueDiligenceNgn: z.coerce.number().min(0),
  holdingMonths: z.coerce.number().min(0).max(60),
  holdingMonthlyNgn: z.coerce.number().min(0),
  financeRatePct: z.coerce.number().min(0).max(100),
  agentFeePct: z.coerce.number().min(0).max(50),
  targetMarginPct: z.coerce.number().min(0).max(90),
});
export type Assumptions = z.infer<typeof assumptionsSchema>;

export const offerInputSchema = assumptionsSchema.extend({
  resaleNgn: z.coerce.number().positive("Enter the estimated resale value"),
  repairNgn: z.coerce.number().min(0),
  askingNgn: z.coerce.number().min(0).optional(),
});
export type OfferInput = z.infer<typeof offerInputSchema>;

/** Sample defaults until the owner sets real ones (stored in settings.offer_assumptions). */
export const DEFAULT_ASSUMPTIONS: Assumptions = {
  contingencyPct: 15,
  legalPct: 5,
  titlePct: 3,
  dueDiligenceNgn: 500_000,
  holdingMonths: 6,
  holdingMonthlyNgn: 250_000,
  financeRatePct: 0,
  agentFeePct: 5,
  targetMarginPct: 20,
};

export const ASSUMPTION_LABELS: Record<keyof Assumptions, { label: string; unit: "%" | "₦" | "months"; hint: string }> = {
  contingencyPct: { label: "Repair contingency", unit: "%", hint: "Added to the repair estimate for surprises." },
  legalPct: { label: "Legal fees on purchase", unit: "%", hint: "Of the price paid." },
  titlePct: { label: "Consent, registration and stamp duty", unit: "%", hint: "Of the price paid." },
  dueDiligenceNgn: { label: "Searches, survey and inspection", unit: "₦", hint: "Fixed cost per deal." },
  holdingMonths: { label: "Months from purchase to sale", unit: "months", hint: "Renovation plus time on the market." },
  holdingMonthlyNgn: { label: "Holding cost per month", unit: "₦", hint: "Security, power, insurance, service charge." },
  financeRatePct: { label: "Cost of money, per year", unit: "%", hint: "0 for a cash purchase." },
  agentFeePct: { label: "Selling fees", unit: "%", hint: "Of the resale price." },
  targetMarginPct: { label: "Target profit", unit: "%", hint: "Of the resale price." },
};

export interface OfferResult {
  maxOfferNgn: number;            // rounded down to the nearest ₦100,000; 0 when the deal doesn't work
  works: boolean;
  repairsNgn: number;             // including contingency
  buyingFeesNgn: number;          // legal + title at the max offer, plus due diligence
  holdingNgn: number;             // monthly holding × months
  financeNgn: number;             // finance cost at the max offer
  sellingFeesNgn: number;
  targetProfitNgn: number;
  totalCostNgn: number;           // everything paid out at the max offer, including the price
  atAsking?: { profitNgn: number; marginPct: number; overMaxNgn: number };
}

const pct = (n: number) => n / 100;
const floorTo = (n: number, step: number) => Math.floor(n / step) * step;

export function costsAt(price: number, x: OfferInput) {
  const repairs = x.repairNgn * (1 + pct(x.contingencyPct));
  const buyingFees = price * (pct(x.legalPct) + pct(x.titlePct)) + x.dueDiligenceNgn;
  const holding = x.holdingMonthlyNgn * x.holdingMonths;
  const finance = price * pct(x.financeRatePct) * (x.holdingMonths / 12);
  const selling = x.resaleNgn * pct(x.agentFeePct);
  const total = price + repairs + buyingFees + holding + finance + selling;
  return { repairs, buyingFees, holding, finance, selling, total, profit: x.resaleNgn - total };
}

export function calculateOffer(input: OfferInput): OfferResult {
  const x = offerInputSchema.parse(input);
  const top =
    x.resaleNgn * (1 - pct(x.agentFeePct) - pct(x.targetMarginPct)) -
    x.repairNgn * (1 + pct(x.contingencyPct)) -
    x.dueDiligenceNgn -
    x.holdingMonthlyNgn * x.holdingMonths;
  const bottom = 1 + pct(x.legalPct) + pct(x.titlePct) + pct(x.financeRatePct) * (x.holdingMonths / 12);
  const raw = top / bottom;
  const works = raw >= 100_000;
  const maxOfferNgn = works ? floorTo(raw, 100_000) : 0;
  const c = costsAt(maxOfferNgn, x);
  const result: OfferResult = {
    maxOfferNgn,
    works,
    repairsNgn: Math.round(c.repairs),
    buyingFeesNgn: Math.round(c.buyingFees),
    holdingNgn: Math.round(c.holding),
    financeNgn: Math.round(c.finance),
    sellingFeesNgn: Math.round(c.selling),
    targetProfitNgn: Math.round(x.resaleNgn * pct(x.targetMarginPct)),
    totalCostNgn: Math.round(c.total),
  };
  if (x.askingNgn && x.askingNgn > 0) {
    const a = costsAt(x.askingNgn, x);
    result.atAsking = {
      profitNgn: Math.round(a.profit),
      marginPct: Math.round((a.profit / x.resaleNgn) * 1000) / 10,
      overMaxNgn: Math.max(0, Math.round(x.askingNgn - maxOfferNgn)),
    };
  }
  return result;
}

/** Read stored assumptions, falling back field by field to the defaults. */
export function readAssumptions(stored: unknown): Assumptions & { isSample: boolean } {
  const obj = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
  const merged = { ...DEFAULT_ASSUMPTIONS, ...obj };
  const parsed = assumptionsSchema.safeParse(merged);
  return { ...(parsed.success ? parsed.data : DEFAULT_ASSUMPTIONS), isSample: obj.isSample !== false };
}
