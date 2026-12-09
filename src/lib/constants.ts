import type { PropertyType } from "./types";

/** Small, client-safe constants (no data imports). */
export const PROPERTY_TYPES: PropertyType[] = [
  "detached-duplex",
  "semi-detached-duplex",
  "terrace",
  "apartment",
  "penthouse",
  "bungalow",
  "land",
];

export const SORTS = {
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  "recently-verified": "Recently verified",
} as const;
export type Sort = keyof typeof SORTS;
