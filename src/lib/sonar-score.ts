import { createHash } from "node:crypto";

/**
 * Sonar scoring: plain rules, no AI. Every sub-score keeps its reason so staff can see
 * why a lead ranks where it does. Weights can be overridden in Settings (sonar_weights).
 */
export interface SubScore { key: string; label: string; points: number; max: number; reason: string }
export interface Scored { score: number; subscores: SubScore[] }

export const PROPERTY_WEIGHTS = { discount: 35, location: 20, title: 15, condition: 10, resale: 10, fit: 10 } as const;
export const SUPPLIER_WEIGHTS = { gap: 35, demand: 25, landed: 20, certification: 10, evidence: 10 } as const;
export type PropertyWeights = Record<keyof typeof PROPERTY_WEIGHTS, number>;
export type SupplierWeights = Record<keyof typeof SUPPLIER_WEIGHTS, number>;

/** Districts where verified homes sell fastest (staff can change this in Settings). */
export const DEFAULT_TARGET_AREAS = [
  "maitama", "asokoro", "wuse-2", "jabi", "katampe", "guzape", "life-camp", "gwarinpa", "lokogoma", "apo", "utako", "wuye", "jahi", "kubwa",
];
export const LIVE_CITIES = ["abuja"];
export const SOON_CITIES = ["lagos", "port-harcourt"];

export interface PropertyLeadInput {
  price_ngn: number | null;
  est_market_ngn: number | null;
  city_slug: string | null;
  area_slug: string | null;
  title_type: string | null;
  kind: string | null;
  bedrooms: number | null;
  purpose: "buy" | "rent";
  signals: string[];
}
export interface PropertyContext { areaMedianNgn?: number | null; targetAreas?: string[]; weights?: Partial<PropertyWeights> }

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const pts = (fraction: number, max: number) => Math.round(clamp(fraction, 0, 1) * max);
const pct = (n: number) => `${Math.round(n * 100)}%`;
const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;

export function scorePropertyLead(l: PropertyLeadInput, ctx: PropertyContext = {}): Scored {
  const w = { ...PROPERTY_WEIGHTS, ...ctx.weights };
  const s: SubScore[] = [];
  const signals = new Set(l.signals.map((x) => x.toLowerCase()));

  // 1. Discount against the market estimate (the lead's own estimate, else the area median).
  const market = l.est_market_ngn ?? ctx.areaMedianNgn ?? null;
  if (l.price_ngn && market) {
    const d = 1 - l.price_ngn / market;
    s.push({ key: "discount", label: "Discount to market", max: w.discount, points: pts(d / 0.3, w.discount),
      reason: d > 0 ? `${pct(d)} below an estimated ${naira(market)}${l.est_market_ngn ? "" : " (area median)"}; 30% or more scores full marks`
        : `Asking ${naira(l.price_ngn)} is at or above the estimate of ${naira(market)}` });
  } else {
    s.push({ key: "discount", label: "Discount to market", max: w.discount, points: 0, reason: l.price_ngn ? "No market estimate for this area yet" : "No asking price published" });
  }

  // 2. Location.
  const targets = ctx.targetAreas ?? DEFAULT_TARGET_AREAS;
  const city = l.city_slug ?? "";
  let loc: [number, string];
  if (LIVE_CITIES.includes(city) && l.area_slug && targets.includes(l.area_slug)) loc = [1, "A target district in a city where Therizo is live"];
  else if (LIVE_CITIES.includes(city)) loc = [0.6, "In a live city, outside the target districts"];
  else if (SOON_CITIES.includes(city)) loc = [0.3, "In a city Therizo opens next"];
  else loc = [0, city ? "Outside Therizo's cities" : "Location not known"];
  s.push({ key: "location", label: "Location", max: w.location, points: pts(loc[0], w.location), reason: loc[1] });

  // 3. Title risk signals.
  const t = (l.title_type ?? "").toLowerCase();
  let title: [number, string];
  if (/c of o|certificate of occupancy|governor/.test(t)) title = [1, "C of O or Governor's Consent claimed (still to be checked at the registry)"];
  else if (/r of o|right of occupancy|deed|allocation|registered/.test(t)) title = [0.6, "Allocation, R of O or deed: needs a full search"];
  else title = [0.2, t ? `"${l.title_type}" is a weaker title` : "No title stated"];
  if (signals.has("court") || signals.has("dispute") || signals.has("litigation")) title = [Math.max(0, title[0] - 0.6), `${title[1]}; court or dispute mentioned`];
  s.push({ key: "title", label: "Title", max: w.title, points: pts(title[0], w.title), reason: title[1] });

  // 4. Condition (renovation needed lowers it: cost and time).
  let cond: [number, string];
  if (signals.has("uncompleted")) cond = [0.2, "Uncompleted building: large and uncertain cost"];
  else if (signals.has("needs-major-repairs")) cond = [0.4, "Needs major repairs"];
  else if (signals.has("needs-renovation")) cond = [0.7, "Needs cosmetic renovation"];
  else cond = [1, "No renovation mentioned"];
  s.push({ key: "condition", label: "Condition", max: w.condition, points: pts(cond[0], w.condition), reason: cond[1] });

  // 5. Resale speed.
  const kind = l.kind ?? "";
  let resale: [number, string];
  if (kind === "land") resale = [0.6, "Land sells, but more slowly than finished homes"];
  else if (kind === "penthouse" || (l.bedrooms ?? 0) >= 6) resale = [0.5, "Large or premium homes take longer to sell"];
  else if ((l.bedrooms ?? 0) >= 2 && (l.bedrooms ?? 0) <= 4) resale = [1, "2–4 bedroom homes sell fastest"];
  else resale = [0.7, kind ? "Average resale speed" : "Property type not known"];
  s.push({ key: "resale", label: "Resale speed", max: w.resale, points: pts(resale[0], w.resale), reason: resale[1] });

  // 6. Fit with what Therizo buys and lists.
  let fit: [number, string];
  if (l.purpose === "rent") fit = [0.3, "A rental: a listing prospect, not a purchase"];
  else if (l.price_ngn && l.price_ngn >= 30_000_000 && l.price_ngn <= 500_000_000) fit = [1, "For sale within ₦30m–₦500m, the range Therizo buys and lists"];
  else fit = [0.4, l.price_ngn ? "For sale outside the ₦30m–₦500m range" : "For sale, price unknown"];
  s.push({ key: "fit", label: "Fit with Therizo", max: w.fit, points: pts(fit[0], w.fit), reason: fit[1] });

  return total(s);
}

// ---------------------------------------------------------------- suppliers
export type DistributorStatus = "NO_DISTRIBUTOR" | "WEAK" | "HAS_DISTRIBUTOR" | "UNKNOWN";
export interface DutyRate { duty_pct: number; vat_pct: number; levies_pct: number; clearing_pct: number }
export interface SupplierLeadInput {
  category: string;
  distributor_status: DistributorStatus;
  evidence_urls: string[];
  certification_note: string | null;
  fob_price_usd: number | null;
  freight_usd: number | null;
}

/** Landed cost in USD: CIF + duty + levies + VAT (on CIF + duty + levies) + clearing. */
export function landedCost(fob: number, freight: number, r: DutyRate) {
  const cif = fob + freight;
  const duty = (cif * r.duty_pct) / 100;
  const levies = (cif * r.levies_pct) / 100;
  const vat = ((cif + duty + levies) * r.vat_pct) / 100;
  const clearing = (cif * r.clearing_pct) / 100;
  const total = cif + duty + levies + vat + clearing;
  const round = (n: number) => Math.round(n * 100) / 100;
  return { cif: round(cif), duty: round(duty), levies: round(levies), vat: round(vat), clearing: round(clearing), total: round(total), multiple: round(total / fob) };
}

const DEMAND: Record<string, [number, string]> = {
  "solar-panels": [1, "Estates and homes buy solar for unreliable grid power"],
  "water-treatment": [1, "Boreholes and estates need water treatment"],
  "security-systems": [1, "Gated estates buy access control and CCTV"],
  "prefab-steel-structures": [0.8, "Prefab speeds up estate building; buyers still cautious"],
  "building-materials-other": [0.5, "General building materials: strong demand, crowded market"],
};

export function scoreSupplierLead(l: SupplierLeadInput, duty: DutyRate | null, weights: Partial<SupplierWeights> = {}): Scored {
  const w = { ...SUPPLIER_WEIGHTS, ...weights };
  const s: SubScore[] = [];
  const gap: Record<DistributorStatus, [number, string]> = {
    NO_DISTRIBUTOR: [1, "No Nigerian distributor on their 'where to buy' pages"],
    WEAK: [0.6, "A distributor is listed but shows little activity"],
    UNKNOWN: [0.3, "Distributor status not checked yet"],
    HAS_DISTRIBUTOR: [0, "Already has a Nigerian distributor"],
  };
  s.push({ key: "gap", label: "Distributor gap", max: w.gap, points: pts(gap[l.distributor_status][0], w.gap), reason: gap[l.distributor_status][1] });
  const d = DEMAND[l.category] ?? [0.4, "Category not in the target list"];
  s.push({ key: "demand", label: "Demand in Nigeria", max: w.demand, points: pts(d[0], w.demand), reason: d[1] });
  if (l.fob_price_usd && duty) {
    const c = landedCost(l.fob_price_usd, l.freight_usd ?? 0, duty);
    const f = c.multiple <= 1.35 ? 1 : c.multiple <= 1.6 ? 0.6 : 0.3;
    s.push({ key: "landed", label: "Landed cost", max: w.landed, points: pts(f, w.landed),
      reason: `Lands at about ${c.multiple}× the factory price ($${c.total.toLocaleString("en-US")} on $${l.fob_price_usd.toLocaleString("en-US")})${l.freight_usd == null ? ", freight not yet known" : ""}` });
  } else {
    s.push({ key: "landed", label: "Landed cost", max: w.landed, points: pts(0.25, w.landed), reason: l.fob_price_usd ? "No duty rate for this category yet" : "No price published yet" });
  }
  const note = (l.certification_note ?? "").toLowerCase();
  const cert: [number, string] = !note ? [0.5, "Certification not checked (SONCAP may be needed)"]
    : /\bnot\b|\bno\b|need|requir|pending|missing|apply/.test(note) ? [0.2, l.certification_note!] : [1, l.certification_note!];
  s.push({ key: "certification", label: "Certification", max: w.certification, points: pts(cert[0], w.certification), reason: cert[1] });
  const n = l.evidence_urls.length;
  s.push({ key: "evidence", label: "Evidence", max: w.evidence, points: pts(n >= 2 ? 1 : n === 1 ? 0.6 : 0, w.evidence), reason: `${n} evidence link${n === 1 ? "" : "s"}` });
  return total(s);
}

function total(s: SubScore[]): Scored {
  const max = s.reduce((a, x) => a + x.max, 0);
  const got = s.reduce((a, x) => a + x.points, 0);
  return { score: max ? Math.round((got / max) * 100) : 0, subscores: s };
}

// ---------------------------------------------------------------- dedupe
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Same property: same address when known, else same city, area, type, bedrooms and price (to the nearest ₦1m). */
export function propertyDedupeKey(l: { city_slug: string | null; area_slug: string | null; kind: string | null; bedrooms: number | null; price_ngn: number | null; address_text?: string | null }): string {
  const base = l.address_text && norm(l.address_text).length >= 8
    ? `addr|${l.city_slug ?? ""}|${norm(l.address_text)}`
    : `facts|${l.city_slug ?? ""}|${l.area_slug ?? ""}|${l.kind ?? ""}|${l.bedrooms ?? ""}|${l.price_ngn ? Math.round(l.price_ngn / 1_000_000) : ""}`;
  return createHash("sha256").update(base).digest("hex").slice(0, 24);
}
export const supplierDedupeKey = (maker: string, website: string | null) =>
  createHash("sha256").update(website ? new URL(website).hostname.replace(/^www\./, "") : norm(maker)).digest("hex").slice(0, 24);
