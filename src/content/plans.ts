/**
 * SAMPLE PRICES. In Phase 2 every plan, price and duration lives in the
 * `plans` table and is edited in the Command Center; nothing is hard-coded.
 */
export interface Plan {
  key: string;
  kind: "verification" | "listing" | "boost" | "subscription";
  name: string;
  priceNgn: number;
  per: string;
  summary: string;
  includes: string[];
  highlight?: boolean;
}

export const PLANS_ARE_SAMPLE = true;

export const VERIFICATION_FEE: Plan = {
  key: "verification",
  kind: "verification",
  name: "Property verification",
  priceNgn: 75_000,
  per: "per property",
  summary: "Required once before any listing goes live, and again at each re-verification.",
  includes: ["Title sighting and registry search (AGIS or state registry)", "Survey plan check", "Lister identity match", "Physical inspection with photos", "Encumbrance and dispute check", "Public verification report and Verified badge"],
};

export const LISTING_PLANS: Plan[] = [
  { key: "list-30", kind: "listing", name: "30 days", priceNgn: 25_000, per: "per listing", summary: "Try the market.", includes: ["Live for 30 days", "Enquiries and inspection requests", "Views and enquiry stats"] },
  { key: "list-60", kind: "listing", name: "60 days", priceNgn: 45_000, per: "per listing", summary: "Most homes sell or let in this window.", includes: ["Live for 60 days", "Everything in 30 days", "Renewal reminder before expiry"], highlight: true },
  { key: "list-90", kind: "listing", name: "90 days", priceNgn: 60_000, per: "per listing", summary: "For land and higher-value homes.", includes: ["Live for 90 days", "Everything in 60 days", "One free photo refresh"] },
];

export const BOOST: Plan = {
  key: "featured-14",
  kind: "boost",
  name: "Featured boost",
  priceNgn: 30_000,
  per: "for 14 days",
  summary: "Top of search results and a home-page slot in your city.",
  includes: ["Pinned in search results", "Featured on the home page", "Featured badge"],
};

export const SUBSCRIPTIONS: Plan[] = [
  { key: "agent", kind: "subscription", name: "Agent", priceNgn: 150_000, per: "per month", summary: "For agents with a steady flow of instructions.", includes: ["5 verified listings included each month", "60-day listing duration", "Agent profile page", "Monthly enquiry report"] },
  { key: "developer", kind: "subscription", name: "Developer", priceNgn: 400_000, per: "per month", summary: "For developers selling units across estates.", includes: ["20 verified listings included each month", "Estate-level title verification", "90-day listing duration", "Two featured boosts each month"], highlight: true },
];
