export type CitySlug = "abuja" | "lagos" | "port-harcourt";

export interface City {
  slug: CitySlug;
  name: string;
  state: string;
  lat: number;
  lng: number;
  /** Launch status: Abuja is live first, the others follow. */
  status: "live" | "coming-soon";
  intro: string;
}

export interface Area {
  slug: string;
  city: CitySlug;
  name: string;
  lat: number;
  lng: number;
  summary: string;
  overview: string[];
  amenities: string[];
  titleNotes: string;
  /** Short facts for the area card. */
  character: string;
}

export type Purpose = "buy" | "rent";

export type PropertyType =
  | "detached-duplex"
  | "semi-detached-duplex"
  | "terrace"
  | "apartment"
  | "penthouse"
  | "bungalow"
  | "land";

export type TitleType =
  | "Certificate of Occupancy (C of O)"
  | "Governor's Consent"
  | "Minister's Consent (FCT)"
  | "Right of Occupancy (R of O)"
  | "Deed of Assignment (on a C of O)";

export type ListerType = "agent" | "developer" | "owner" | "therizo";

export interface Photo {
  src: string;
  alt: string;
  credit?: string;
}

export interface VerificationCheck {
  key:
    | "title"
    | "registry"
    | "survey"
    | "identity"
    | "inspection"
    | "encumbrance";
  label: string;
  result: "passed" | "noted";
  detail: string;
}

export interface VerificationSummary {
  verifiedOn: string; // ISO date
  reviewer: string; // role + initials, never a private document
  nextReviewDue: string; // ISO date
  checks: VerificationCheck[];
}

export interface Lister {
  type: ListerType;
  name: string;
  company?: string;
  verifiedSince: string; // ISO date
  registration?: string;
  listingsCount: number;
}

export interface Listing {
  id: string; // short public id
  slug: string;
  title: string;
  city: CitySlug;
  area: string;
  purpose: Purpose;
  type: PropertyType;
  priceNgn: number;
  pricePeriod: "total" | "per-year";
  bedrooms?: number;
  bathrooms?: number;
  sizeSqm?: number;
  plotSqm?: number;
  parking?: number;
  furnishing?: "furnished" | "semi-furnished" | "unfurnished";
  completion?: "completed" | "off-plan";
  features: string[];
  description: string[];
  photos: Photo[];
  videoUrl?: string;
  lat: number;
  lng: number;
  titleType: TitleType;
  verification: VerificationSummary;
  lister: Lister;
  therizoOwned: boolean;
  featured: boolean;
  listedAt: string;
  updatedAt: string;
  expiresAt: string;
  /** Every Phase 1 record is sample data and is labelled as such on screen. */
  isSample: boolean;
}
