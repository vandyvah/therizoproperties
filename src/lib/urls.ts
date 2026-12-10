import type { Listing } from "./types";

/** /properties/abuja/maitama/4-bed-detached-duplex-k7m2qp */
export function listingPath(l: Pick<Listing, "city" | "area" | "slug" | "id">): string {
  return `/properties/${l.city}/${l.area}/${l.slug}-${l.id}`;
}

export const cityPath = (city: string) => `/properties/${city}`;
export const areaPath = (city: string, area: string) => `/properties/${city}/${area}`;
export const guidePath = (slug: string) => `/guides/${slug}`;

/** The public id is the part after the last hyphen. Slug text is cosmetic. */
export function parseListingSegment(segment: string): { slug: string; id: string } | null {
  const i = segment.lastIndexOf("-");
  if (i <= 0 || i === segment.length - 1) return null;
  const id = segment.slice(i + 1);
  if (!/^[a-z0-9]{6}$/.test(id)) return null;
  return { slug: segment.slice(0, i), id };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** A same-site path to return to after sign-in or sign-up; anything else becomes /account. */
export const safeNext = (n: unknown): string =>
  typeof n === "string" && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/account";
