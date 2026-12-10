import type { Listing, PropertyType } from "./types";

const ngnFull = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

/** ₦450,000,000 */
export function formatNgn(amount: number): string {
  return `₦${ngnFull.format(Math.round(amount))}`;
}

/** Nigerian shorthand: ₦450m, ₦1.25bn, ₦850k. */
export function formatNgnCompact(amount: number): string {
  const abs = Math.abs(amount);
  const trim = (n: number) => n.toFixed(2).replace(/\.?0+$/, "");
  if (abs >= 1_000_000_000) return `₦${trim(amount / 1_000_000_000)}bn`;
  if (abs >= 1_000_000) return `₦${trim(amount / 1_000_000)}m`;
  if (abs >= 1_000) return `₦${trim(amount / 1_000)}k`;
  return `₦${ngnFull.format(amount)}`;
}

export const TYPE_LABEL: Record<PropertyType, string> = {
  "detached-duplex": "Detached duplex",
  "semi-detached-duplex": "Semi-detached duplex",
  terrace: "Terrace",
  apartment: "Apartment",
  penthouse: "Penthouse",
  bungalow: "Bungalow",
  land: "Land",
};

export function priceSuffix(l: Pick<Listing, "pricePeriod">): string {
  return l.pricePeriod === "per-year" ? " / year" : "";
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });
}

export function formatArea(sqm: number): string {
  return `${ngnFull.format(sqm)} m²`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** ISO date (YYYY-MM-DD) a number of days from now, e.g. the earliest inspection date. */
export function isoDateFromNow(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Supabase returns an embedded to-one relation as an object or a one-item array, depending on the query. */
export function one<T>(x: T | T[] | null | undefined): T | null {
  return Array.isArray(x) ? (x[0] ?? null) : (x ?? null);
}

/** Whole days since an ISO date (server-rendered pages only). */
export function daysSince(iso: string | null | undefined): number {
  return iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)) : 0;
}

/** ISO timestamp n days before now. */
export const isoDaysAgo = (days: number): string => new Date(Date.now() - days * 86_400_000).toISOString();

/** The calendar date in Lagos (UTC+1, no daylight saving) as YYYY-MM-DD. */
export const lagosDate = (d: Date | string = new Date()): string => new Date(new Date(d).getTime() + 3_600_000).toISOString().slice(0, 10);
