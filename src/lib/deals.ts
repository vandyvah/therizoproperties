/** The acquisition pipeline, in order. "dropped" sits outside the board. */
export const STAGES = [
  { key: "new", label: "New", hint: "Just in; nobody has looked yet." },
  { key: "reviewing", label: "Reviewing", hint: "Location, condition and price look worth a closer look." },
  { key: "title_check", label: "Title check", hint: "Registry search and document review under way." },
  { key: "inspection_booked", label: "Inspection booked", hint: "A visit is arranged with the seller." },
  { key: "offer_made", label: "Offer made", hint: "Written offer sent; waiting for the seller." },
  { key: "under_contract", label: "Under contract", hint: "Offer accepted; lawyers on the sale agreement." },
  { key: "acquired", label: "Acquired", hint: "Paid for and title transferred. Needs the purchase price." },
  { key: "renovating", label: "Renovating", hint: "Works under way." },
  { key: "listed", label: "Listed", hint: "Creates the Therizo Owned listing, which must pass verification." },
  { key: "sold", label: "Sold", hint: "Sale completed. Needs the sale price; takes the listing down." },
  { key: "dropped", label: "Dropped", hint: "Not going ahead. Needs a reason." },
] as const;

export type Stage = (typeof STAGES)[number]["key"];
export const BOARD_STAGES = STAGES.filter((s) => s.key !== "dropped");
export const stageLabel = (k: string) => STAGES.find((s) => s.key === k)?.label ?? k;

export interface DealMoney {
  sale_price_ngn?: number | string | null;
  list_price_ngn?: number | string | null;
  est_resale_ngn?: number | string | null;
  offer_ngn?: number | string | null;
  asking_price_ngn?: number | string | null;
}

/** The best figure known so far for a deal, matching the acquisition_pipeline view. */
export function dealValue(d: DealMoney): number {
  for (const v of [d.sale_price_ngn, d.list_price_ngn, d.est_resale_ngn, d.offer_ngn, d.asking_price_ngn]) {
    if (v !== null && v !== undefined && v !== "") return Number(v);
  }
  return 0;
}

/** Profit on a completed deal (sale − purchase − repairs), or null until it is known. */
export function realisedProfit(d: { sale_price_ngn?: number | null; purchase_price_ngn?: number | null; repair_budget_ngn?: number | null }): number | null {
  if (!d.sale_price_ngn || !d.purchase_price_ngn) return null;
  return Number(d.sale_price_ngn) - Number(d.purchase_price_ngn) - Number(d.repair_budget_ngn ?? 0);
}

export const SUBMISSION_STATUS: Record<string, string> = {
  new: "New", reviewing: "Reviewing", converted: "Deal opened", declined: "Declined", spam: "Spam",
};
export const REASON_LABEL: Record<string, string> = {
  "urgent-sale": "Urgent sale", relocation: "Relocation", debt: "Debt", inheritance: "Inheritance", "repairs-needed": "Repairs needed", other: "Other",
};
export const CONDITION_LABEL: Record<string, string> = {
  good: "Good, ready to live in", "needs-cosmetic-work": "Needs cosmetic work", "needs-major-repairs": "Needs major repairs",
  "uncompleted-building": "Uncompleted building", land: "Land only",
};
export const TIMELINE_LABEL: Record<string, string> = {
  "within-2-weeks": "Within 2 weeks", "within-1-month": "Within a month", "within-3-months": "Within 3 months", flexible: "Flexible",
};
export const DOCUMENT_LABEL: Record<string, string> = {
  "c-of-o": "Certificate of Occupancy", "governors-consent": "Governor's / Minister's Consent", "r-of-o": "Right of Occupancy",
  "deed-of-assignment": "Deed of Assignment", "survey-plan": "Survey plan", "building-approval": "Building approval", none: "None / not sure",
};
