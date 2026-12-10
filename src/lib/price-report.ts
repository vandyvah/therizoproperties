/**
 * City price report, computed from Therizo's own verified listings.
 *
 * What it is: asking prices of listings that passed verification and were live
 * on the day the report was computed. What it is not: completed sale prices,
 * valuations, or a survey of the whole market. Every page that shows it says so.
 *
 * Small samples mislead, so a figure is only published when at least
 * MIN_LISTINGS listings stand behind it. Areas below that are counted in the
 * city totals but not shown on their own.
 */
import { areasIn, getArea, getCity } from "@/data/places";
import type { CitySlug, Listing } from "./types";
import { formatNgn } from "./format";

export const PRICE_REPORT_METHOD_VERSION = "v1";
export const MIN_LISTINGS = 3;

export interface PriceFigure {
  count: number;
  median?: number;
  low?: number; // 25th percentile
  high?: number; // 75th percentile
  medianPerSqm?: number;
}

export interface AreaRow {
  area: string;
  name: string;
  homesForSale: PriceFigure;
  homesForRent: PriceFigure;
}

export interface BedroomRow {
  bedrooms: string; // "1–2", "3", "4", "5+"
  homesForSale: PriceFigure;
}

export interface PriceReport {
  city: CitySlug;
  cityName: string;
  asOf: string; // ISO date the listings were read
  methodVersion: string;
  listingCount: number;
  isSample: boolean;
  homesForSale: PriceFigure;
  homesForRent: PriceFigure;
  land: PriceFigure;
  byBedrooms: BedroomRow[];
  areas: AreaRow[];
  /** Areas with listings but too few to publish their own figures. */
  areasWithTooFew: string[];
}

/** Linear-interpolated percentile of a sorted list (p from 0 to 1). */
export function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return NaN;
  const i = (sorted.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return Math.round(sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (i - lo));
}

/** Rounded to 3 significant figures: the report gives ranges, not false precision. */
export const roundPrice = (n: number) => {
  if (!Number.isFinite(n) || n <= 0) return n;
  const step = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 2);
  return Math.round(n / step) * step;
};

export function figure(prices: number[], perSqm: number[] = []): PriceFigure {
  const count = prices.length;
  if (count < MIN_LISTINGS) return { count };
  const s = [...prices].sort((a, b) => a - b);
  const sq = [...perSqm].sort((a, b) => a - b);
  return {
    count,
    median: roundPrice(percentile(s, 0.5)),
    low: roundPrice(percentile(s, 0.25)),
    high: roundPrice(percentile(s, 0.75)),
    medianPerSqm: sq.length >= MIN_LISTINGS ? roundPrice(percentile(sq, 0.5)) : undefined,
  };
}

const isHomeForSale = (l: Listing) => l.purpose === "buy" && l.type !== "land";
const isHomeForRent = (l: Listing) => l.purpose === "rent" && l.type !== "land";
const isLand = (l: Listing) => l.purpose === "buy" && l.type === "land";
const perSqm = (list: Listing[], size: (l: Listing) => number | undefined) =>
  list.flatMap((l) => {
    const s = size(l);
    return s && s > 0 ? [l.priceNgn / s] : [];
  });

const BEDROOM_BANDS: { label: string; test: (b: number) => boolean }[] = [
  { label: "1–2", test: (b) => b >= 1 && b <= 2 },
  { label: "3", test: (b) => b === 3 },
  { label: "4", test: (b) => b === 4 },
  { label: "5+", test: (b) => b >= 5 },
];

export function computePriceReport(all: Listing[], city: CitySlug, asOf = new Date()): PriceReport {
  const list = all.filter((l) => l.city === city);
  const sale = list.filter(isHomeForSale);
  const rent = list.filter(isHomeForRent);
  const land = list.filter(isLand);

  const areas: AreaRow[] = [];
  const areasWithTooFew: string[] = [];
  const known = new Set(areasIn(city).map((a) => a.slug));
  const slugs = [...new Set(list.map((l) => l.area))].filter((s) => known.has(s));
  for (const slug of slugs) {
    const inArea = list.filter((l) => l.area === slug);
    const row: AreaRow = {
      area: slug,
      name: getArea(city, slug)?.name ?? slug,
      homesForSale: figure(inArea.filter(isHomeForSale).map((l) => l.priceNgn), perSqm(inArea.filter(isHomeForSale), (l) => l.sizeSqm)),
      homesForRent: figure(inArea.filter(isHomeForRent).map((l) => l.priceNgn)),
    };
    if (row.homesForSale.median === undefined && row.homesForRent.median === undefined) areasWithTooFew.push(row.name);
    else areas.push(row);
  }
  areas.sort((a, b) => (b.homesForSale.median ?? 0) - (a.homesForSale.median ?? 0) || a.name.localeCompare(b.name));

  return {
    city,
    cityName: getCity(city)?.name ?? city,
    asOf: asOf.toISOString().slice(0, 10),
    methodVersion: PRICE_REPORT_METHOD_VERSION,
    listingCount: list.length,
    isSample: list.some((l) => l.isSample),
    homesForSale: figure(sale.map((l) => l.priceNgn), perSqm(sale, (l) => l.sizeSqm)),
    homesForRent: figure(rent.map((l) => l.priceNgn)),
    land: figure(land.map((l) => l.priceNgn), perSqm(land, (l) => l.plotSqm)),
    byBedrooms: BEDROOM_BANDS.map((b) => ({
      bedrooms: b.label,
      homesForSale: figure(sale.filter((l) => l.bedrooms !== undefined && b.test(l.bedrooms)).map((l) => l.priceNgn)),
    })),
    areas,
    areasWithTooFew: areasWithTooFew.sort(),
  };
}

/** URL slug of a city's report, e.g. "abuja-property-price-report". */
export const reportSlug = (city: CitySlug) => `${city}-property-price-report`;
export const reportPath = (city: CitySlug) => `/reports/${reportSlug(city)}`;
/** Monthly editions are addressed by month: /reports/abuja-property-price-report/2026-12. */
export const editionPath = (city: CitySlug, edition: string) => `${reportPath(city)}/${edition.slice(0, 7)}`;
export const cityFromReportSlug = (slug: string): CitySlug | undefined => {
  const m = /^([a-z-]+)-property-price-report$/.exec(slug);
  return m && getCity(m[1]!) ? (m[1] as CitySlug) : undefined;
};
/** First day of the month, the key of a monthly edition. */
export const editionOf = (d: Date) => `${d.toISOString().slice(0, 7)}-01`;

/** A one-sentence direct answer, for the top of the page and for answer engines. */
export function headline(r: PriceReport, when: string): string {
  const parts: string[] = [];
  if (r.homesForSale.median) parts.push(`the median asking price of a verified home for sale in ${r.cityName} was ₦${r.homesForSale.median.toLocaleString("en-NG")} (${r.homesForSale.count} homes)`);
  if (r.homesForRent.median) parts.push(`the median rent was ₦${r.homesForRent.median.toLocaleString("en-NG")} a year (${r.homesForRent.count} homes)`);
  if (!parts.length) return `There are not yet enough verified listings in ${r.cityName} to publish reliable price figures (${r.listingCount} live listings as of ${when}).`;
  return `As of ${when}, ${parts.join(", and ")}, based on Therizo's own verified listings.`;
}

/** Questions answered on every report page, and marked up as FAQPage. */
export function reportFaqs(r: PriceReport, when: string): { q: string; a: string }[] {
  const sale = r.homesForSale;
  const rent = r.homesForRent;
  return [
    {
      q: `How much does a house cost in ${r.cityName}?`,
      a: sale.median
        ? `As of ${when}, the median asking price of a verified home for sale in ${r.cityName} on Therizo is ${formatNgn(sale.median)}, and the middle half of homes are listed between ${formatNgn(sale.low!)} and ${formatNgn(sale.high!)} (${sale.count} homes). Prices vary widely by area: see the table by area.`
        : `There are not yet enough verified homes for sale in ${r.cityName} on Therizo to give a reliable figure. We publish a figure once at least ${MIN_LISTINGS} verified listings stand behind it.`,
    },
    {
      q: `How much is rent in ${r.cityName}?`,
      a: rent.median
        ? `As of ${when}, the median asking rent of a verified home in ${r.cityName} on Therizo is ${formatNgn(rent.median)} a year (${rent.count} homes). Landlords in Nigeria usually ask for one or two years' rent in advance.`
        : `There are not yet enough verified homes for rent in ${r.cityName} on Therizo to give a reliable figure.`,
    },
    {
      q: "Are these sale prices or asking prices?",
      a: "Asking prices. They are the prices listers set on verified listings that were live when the report was computed. Completed sale prices in Nigeria are rarely published, and the final price is often negotiated below the asking price.",
    },
    {
      q: "Why do these figures differ from other price reports?",
      a: "Most Nigerian price figures come from unverified adverts, which include duplicates, fake listings and stale prices. This report counts only listings whose title, registry record, survey, lister identity, condition and any charges or disputes Therizo checked, and counts each property once, so it is smaller but cleaner.",
    },
  ];
}
