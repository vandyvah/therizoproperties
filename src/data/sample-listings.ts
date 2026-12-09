/**
 * SAMPLE DATA — Phase 1 only. Every record has isSample: true and is labelled
 * "Sample listing" on screen. Lister names are fictional and marked (sample).
 * Photos are Unsplash-licence images hotlinked from images.unsplash.com; real
 * listings use the lister's own uploads (no scraped photos).
 */
import type { Listing, Photo, TitleType, VerificationCheck } from "@/lib/types";

const u = (id: string, alt: string, credit: string): Photo => ({
  src: `https://images.unsplash.com/photo-${id}`,
  alt,
  credit: `${credit} / Unsplash`,
});

// Photo library (Unsplash, free licence).
const P = {
  e1: u("1505843513577-22bb7d21e455", "Large stone house with lit windows at dusk", "Daniel Barnes"),
  e2: u("1706808849780-7a04fbac83ef", "Modern house with a swimming pool and lounge chairs", "Salman Saqib"),
  e3: u("1613490493576-7fde63acd811", "White and timber modern house with a pool", "Avi Werde"),
  e4: u("1670589953882-b94c9cb380f5", "Detached house with a pool and garden", "Salman Saqib"),
  e5: u("1679364297777-1db77b6199be", "Modern house with a car parked on the driveway", "D5 Render"),
  e6: u("1706808849777-96e0d7be3bb7", "Modern house with a large front lawn", "Salman Saqib"),
  e7: u("1678575326996-a1bf09b86158", "Two-storey house with many windows and balconies", "Willian Reis"),
  e8: u("1580587771525-78b9dba3b914", "Contemporary two-storey house with a swimming pool", "Yaroslav Alekseenko"),
  e9: u("1721815693498-cc28507c0ba2", "Two-storey family house with balconies", "Naksha Banwao"),
  e10: u("1600596542815-ffad4c1539a9", "White contemporary house exterior", "Frames For Your Heart"),
  e11: u("1757524492552-d47a66a2b63e", "Modern house with large windows at dusk", "Michael Brown"),
  e12: u("1512917774080-9991f1c4c750", "White and grey house beside a swimming pool", "Frames For Your Heart"),
  e13: u("1782720829237-ec146b0afe0a", "Modern house with palm trees and a car in the driveway", "Maverick Frame"),
  a1: u("1515263487990-61b07816b324", "Apartment building seen from below", "Luke van Zyl"),
  a2: u("1479839672679-a46483c0e7c8", "White modern apartment building", "Joel Filipe"),
  a3: u("1784853879843-f3c5aacf2569", "Apartment building with many balconies", "SM Rodriguez"),
  a4: u("1612637968894-660373e23b03", "Brown and white apartment building", "Isaac Quesada"),
  a5: u("1545324418-cc1a3fa10c00", "High-rise apartment building", "Marlene Céline Nordvik"),
  a6: u("1760235674447-fe0cc115b697", "Modern apartment building with balconies", "Dmytro Yarish"),
  a7: u("1624204386084-dd8c05e32226", "Apartment building with glass balconies at sunset", "Tobias Wilden"),
  a8: u("1580216643062-cf460548a66a", "White apartment building under a blue sky", "Malcolm Shadrach"),
  l1: u("1583847268964-b28dc8f51f92", "Living room with a large window", "Minh Pham"),
  l2: u("1631679706909-1844bbd07221", "Furnished living room with a mirror", "Spacejoy"),
  l3: u("1598928506311-c55ded91a20c", "Living room with white sofas and dark shelving", "Lotus Design N Print"),
  l4: u("1605774337664-7a846e9cdf17", "Grey sofa beside a wooden coffee table", "Katja Rooke"),
  k1: u("1696986681606-b156ccd761c5", "Kitchen with a cooker beside a window", "Clay Banks"),
  k2: u("1628745277862-bc0b2d68c50c", "White and wood kitchen counter", "Zac Gudakov"),
  k3: u("1778731660397-6a66493be391", "Kitchen with an island and bar stools", "Franco Debartolo"),
  k4: u("1632583824020-937ae9564495", "Modern kitchen with a breakfast bar", "Kam Idris"),
  k6: u("1611095210561-67f0832b1ca3", "Dining table and chairs in an open kitchen", "Lotus Design N Print"),
  b1: u("1616594039964-ae9021a400a0", "Bedroom with an upholstered bed and chandelier", "Spacejoy"),
  b2: u("1560185893-a55cbc8c57e8", "Bedroom with dark walls and a large bed", "Francesca Tosolini"),
  b3: u("1562438668-bcf0ca6578f0", "Bedroom with a grey bed", "Liu Qiang"),
  b4: u("1765862835193-3c37388a409e", "Large bedroom with modern furniture", "Puscas Adryan"),
  b5: u("1633505650701-6104c4fc72c2", "Bright bedroom with a large bed", "Spacejoy"),
  b6: u("1765862835319-18fb6f8caff6", "Minimal bedroom with a large bed", "Puscas Adryan"),
  t1: u("1584622650111-993a426fbf0a", "Bathroom with a shower and vanity", "Lotus Design N Print"),
  t2: u("1631889993959-41b4e9c6e3c5", "Bathroom with a bathtub", "Backbone"),
  t3: u("1771681278369-e2a5480b8c29", "Bathroom with marble finishes", "Clay Banks"),
  t4: u("1763485956310-55f3c0e822d5", "Bathroom with stone tiles and a wooden vanity", "Peter Muniz"),
  t5: u("1733426107854-ee00a25d72a7", "Bathroom with a tub beside a large window", "Murad Kerimli"),
  p1: u("1747854805840-9be7d5e360e6", "Surveyed development plots in a grassy area", "Alphonse Oudia"),
  p2: u("1587745890135-20db8c79b027", "Open grassy plot", "Maria Krasnova"),
  p3: u("1495107334309-fcf20504a5ab", "Open land with trees", "Benjamin Davies"),
  p4: u("1600270074098-f51a52d71a37", "Grass field under white clouds", "Pasindu Uthpala"),
} as const;

export const PHOTO_LIBRARY = P;

const REVIEWER = "Therizo verification team · reviewer ref. V-104 (sample)";

function addMonths(iso: string, months: number): string {
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}
function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function checks(title: TitleType, registry: string, opts: { land?: boolean; note?: string } = {}): VerificationCheck[] {
  return [
    { key: "title", label: "Title document", result: "passed", detail: `${title} sighted in original and reference recorded.` },
    { key: "registry", label: "Land registry search", result: "passed", detail: `Search at ${registry} matches the plot, file number and current holder.` },
    { key: "survey", label: "Survey plan", result: "passed", detail: "Survey coordinates checked against the registry and the site; no overlap with government acquisition." },
    { key: "identity", label: "Lister identity", result: "passed", detail: "Lister's ID and authority to sell matched to the title holder." },
    {
      key: "inspection",
      label: "Physical inspection",
      result: "passed",
      detail: opts.land ? "Site visited; beacons located and boundaries walked." : "Property visited and photographed by a Therizo inspector; condition matches the listing.",
    },
    {
      key: "encumbrance",
      label: "Encumbrance and dispute check",
      result: opts.note ? "noted" : "passed",
      detail: opts.note ?? "No mortgage, caveat or court dispute found on the title.",
    },
  ];
}

const AGIS = "AGIS (Abuja Geographic Information Systems)";
const LAGOS_REG = "the Lagos State Land Registry";
const RIVERS_REG = "the Rivers State Ministry of Lands and Survey";

type Seed = Omit<Listing, "verification" | "expiresAt" | "isSample" | "updatedAt"> & {
  verifiedOn: string;
  registry: string;
  land?: boolean;
  note?: string;
};

function build(s: Seed): Listing {
  const { verifiedOn, registry, land, note, ...rest } = s;
  return {
    ...rest,
    verification: {
      verifiedOn,
      reviewer: REVIEWER,
      nextReviewDue: addMonths(verifiedOn, 6),
      checks: checks(s.titleType, registry, { land, note }),
    },
    updatedAt: s.listedAt,
    expiresAt: addDays(s.listedAt, 90),
    isSample: true,
  };
}

const kestrel = { type: "developer", name: "Kestrel Homes (sample)", company: "Kestrel Homes Ltd (sample)", verifiedSince: "2026-09-14", listingsCount: 4 } as const;
const amana = { type: "agent", name: "Amana Realty (sample)", company: "Amana Realty (sample)", verifiedSince: "2026-10-02", listingsCount: 5 } as const;
const owner = { type: "owner", name: "Private owner (identity verified, sample)", verifiedSince: "2026-11-03", listingsCount: 1 } as const;
const therizo = { type: "therizo", name: "Therizo Owned", company: "Therizo Property and Development Corporation", verifiedSince: "2026-09-01", listingsCount: 3 } as const;
const harbour = { type: "agent", name: "Harbourline Estates (sample)", company: "Harbourline Estates (sample)", verifiedSince: "2026-11-10", registration: "LASRERA reg. LA/SAMPLE/0193", listingsCount: 3 } as const;

export const SAMPLE_LISTINGS: Listing[] = [
  build({
    id: "k7m2qp", slug: "5-bed-detached-duplex", title: "Five-bedroom detached duplex with pool on a quiet Maitama close",
    city: "abuja", area: "maitama", purpose: "buy", type: "detached-duplex", priceNgn: 1_650_000_000, pricePeriod: "total",
    bedrooms: 5, bathrooms: 6, sizeSqm: 620, plotSqm: 1400, parking: 4, furnishing: "unfurnished", completion: "completed",
    features: ["Swimming pool", "Boys' quarters (2 rooms)", "Fitted kitchen with pantry", "Family lounge", "CCTV and electric fence", "Borehole and water treatment", "500 kVA estate transformer", "Inverter and solar backup"],
    description: [
      "A well-kept five-bedroom detached duplex on a quiet close off Mississippi Street, a short drive from the diplomatic zone.",
      "Every bedroom is en suite. The ground floor has a formal living room, a family lounge opening to the pool terrace, a guest bedroom and a fitted kitchen with a separate pantry and laundry.",
      "The plot includes two-room boys' quarters, parking for four cars and a landscaped garden.",
    ],
    photos: [P.e4, P.l3, P.k3, P.b1, P.t3, P.e12],
    lat: 9.0921, lng: 7.4968, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-11-18", registry: AGIS,
    lister: amana, therizoOwned: false, featured: true, listedAt: "2026-11-20",
  }),
  build({
    id: "b4x9nd", slug: "4-bed-semi-detached-duplex", title: "Four-bedroom semi-detached duplex in a gated Katampe Extension estate",
    city: "abuja", area: "katampe-extension", purpose: "buy", type: "semi-detached-duplex", priceNgn: 285_000_000, pricePeriod: "total",
    bedrooms: 4, bathrooms: 5, sizeSqm: 310, plotSqm: 420, parking: 2, furnishing: "unfurnished", completion: "completed",
    features: ["Gated estate with 24-hour security", "Boys' quarters", "Rooftop terrace with city views", "Fitted kitchen", "Estate water and power"],
    description: [
      "A newly completed four-bedroom semi-detached duplex in a gated estate on the Katampe hills, with a rooftop terrace looking south over the city.",
      "The estate's title over the land was checked at AGIS as well as the unit's own allocation, so the buyer gets a clean chain from the developer.",
    ],
    photos: [P.e9, P.l1, P.k4, P.b5, P.t1],
    lat: 9.1194, lng: 7.4651, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-11-25", registry: AGIS,
    lister: kestrel, therizoOwned: false, featured: true, listedAt: "2026-11-27",
  }),
  build({
    id: "q3r8tw", slug: "4-bed-terrace", title: "Renovated four-bedroom terrace on a Gwarinpa avenue — Therizo Owned",
    city: "abuja", area: "gwarinpa", purpose: "buy", type: "terrace", priceNgn: 215_000_000, pricePeriod: "total",
    bedrooms: 4, bathrooms: 4, sizeSqm: 260, plotSqm: 300, parking: 2, furnishing: "unfurnished", completion: "completed",
    features: ["Fully renovated 2026", "New roof and wiring", "Solar and inverter", "Fitted kitchen", "Boys' quarters"],
    description: [
      "Bought by Therizo through the Sell to Therizo programme, renovated top to bottom and re-verified before listing.",
      "Work completed in 2026 includes a new roof, full rewiring, new plumbing, a solar and inverter system and a new fitted kitchen. The renovation scope and receipts are available to serious buyers.",
    ],
    photos: [P.e7, P.l4, P.k2, P.b3, P.t4],
    lat: 9.1102, lng: 7.4087, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-11-05", registry: AGIS,
    lister: therizo, therizoOwned: true, featured: true, listedAt: "2026-11-08",
  }),
  build({
    id: "h6p1zc", slug: "3-bed-apartment", title: "Three-bedroom serviced apartment off Aminu Kano Crescent",
    city: "abuja", area: "wuse-2", purpose: "rent", type: "apartment", priceNgn: 14_000_000, pricePeriod: "per-year",
    bedrooms: 3, bathrooms: 3, sizeSqm: 165, parking: 1, furnishing: "furnished", completion: "completed",
    features: ["Fully furnished", "Service charge includes power and water", "Lift", "Gym", "Underground parking"],
    description: [
      "A furnished three-bedroom apartment in a serviced block, two minutes' walk from the restaurants of Aminu Kano Crescent.",
      "Rent is quoted per year; service charge is billed separately and covers 24-hour power, water, security and the gym.",
    ],
    photos: [P.a6, P.l2, P.k1, P.b6, P.t2],
    lat: 9.0803, lng: 7.4719, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-11-29", registry: AGIS,
    lister: amana, therizoOwned: false, featured: false, listedAt: "2026-12-01",
  }),
  build({
    id: "m9d5vf", slug: "1200-sqm-residential-land", title: "1,200 m² serviced residential plot with hill views in Guzape",
    city: "abuja", area: "guzape", purpose: "buy", type: "land", priceNgn: 420_000_000, pricePeriod: "total",
    plotSqm: 1200, features: ["Serviced plot", "Tarred access road", "Hillside view", "Beacons in place"],
    description: [
      "A 1,200 m² residential plot in a serviced part of Guzape, with a tarred access road and views across the hills.",
      "The plot has a Certificate of Occupancy; Therizo's inspector located all four beacons and walked the boundary against the survey plan.",
    ],
    photos: [P.p1, P.p3, P.p2],
    lat: 9.0161, lng: 7.5122, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-11-12", registry: AGIS, land: true,
    lister: owner, therizoOwned: false, featured: true, listedAt: "2026-11-14",
  }),
  build({
    id: "w2c7ks", slug: "6-bed-detached-duplex", title: "Six-bedroom detached house on a hillside plot in Asokoro",
    city: "abuja", area: "asokoro", purpose: "buy", type: "detached-duplex", priceNgn: 2_350_000_000, pricePeriod: "total",
    bedrooms: 6, bathrooms: 7, sizeSqm: 840, plotSqm: 2100, parking: 6, furnishing: "unfurnished", completion: "completed",
    features: ["Hillside plot with city views", "Swimming pool", "Cinema room", "Staff quarters", "Two kitchens", "Lift"],
    description: [
      "A large six-bedroom home on a hillside plot in Asokoro with views over the city, a pool terrace and a private cinema room.",
      "The house has a lift to all floors, a show kitchen and a separate working kitchen, and staff quarters for four.",
    ],
    photos: [P.e3, P.l3, P.k3, P.b4, P.t5, P.e2],
    lat: 9.0402, lng: 7.5363, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-10-28", registry: AGIS,
    lister: amana, therizoOwned: false, featured: true, listedAt: "2026-10-30",
  }),
  build({
    id: "t8n4jy", slug: "2-bed-apartment", title: "Two-bedroom lakeside apartment in Jabi",
    city: "abuja", area: "jabi", purpose: "rent", type: "apartment", priceNgn: 7_500_000, pricePeriod: "per-year",
    bedrooms: 2, bathrooms: 2, sizeSqm: 110, parking: 1, furnishing: "semi-furnished", completion: "completed",
    features: ["Lake views", "Walk to Jabi Lake Mall", "Backup power", "Secure parking"],
    description: ["A bright two-bedroom apartment a short walk from Jabi Lake Mall, with views across the lake from the living room."],
    photos: [P.a7, P.l1, P.k6, P.b5],
    lat: 9.0717, lng: 7.4238, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-12-02", registry: AGIS,
    lister: amana, therizoOwned: false, featured: false, listedAt: "2026-12-03",
  }),
  build({
    id: "f5g3lb", slug: "3-bed-terrace", title: "Three-bedroom terrace in a Lokogoma family estate",
    city: "abuja", area: "lokogoma", purpose: "buy", type: "terrace", priceNgn: 98_000_000, pricePeriod: "total",
    bedrooms: 3, bathrooms: 3, sizeSqm: 180, plotSqm: 220, parking: 1, furnishing: "unfurnished", completion: "completed",
    features: ["Gated estate", "Children's play area", "Estate borehole", "Paved roads"],
    description: [
      "A three-bedroom terrace in a gated family estate, finished in 2025.",
      "The developer's estate title and the unit's sub-allocation were both checked, and the estate road was inspected for year-round access.",
    ],
    photos: [P.e10, P.l4, P.k2, P.b3],
    lat: 8.9822, lng: 7.4489, titleType: "Right of Occupancy (R of O)", verifiedOn: "2026-11-21", registry: AGIS,
    note: "Estate holds a recertified R of O; C of O application lodged at AGIS. No dispute found.",
    lister: kestrel, therizoOwned: false, featured: false, listedAt: "2026-11-23",
  }),
  build({
    id: "r1v6eh", slug: "4-bed-detached-duplex", title: "Four-bedroom detached duplex in a Life Camp close",
    city: "abuja", area: "life-camp", purpose: "buy", type: "detached-duplex", priceNgn: 340_000_000, pricePeriod: "total",
    bedrooms: 4, bathrooms: 5, sizeSqm: 380, plotSqm: 600, parking: 3, furnishing: "unfurnished", completion: "completed",
    features: ["Boys' quarters", "Study", "Large garden", "Electric fence"],
    description: ["A four-bedroom detached duplex with a study and a generous garden, on a quiet close between Jabi and Gwarinpa."],
    photos: [P.e8, P.l2, P.k4, P.b2, P.t1],
    lat: 9.0812, lng: 7.4063, titleType: "Minister's Consent (FCT)", verifiedOn: "2026-11-15", registry: AGIS,
    lister: owner, therizoOwned: false, featured: false, listedAt: "2026-11-17",
  }),
  build({
    id: "y7k2ma", slug: "3-bed-bungalow", title: "Three-bedroom bungalow near the Kubwa expressway — Therizo Owned",
    city: "abuja", area: "kubwa", purpose: "buy", type: "bungalow", priceNgn: 62_000_000, pricePeriod: "total",
    bedrooms: 3, bathrooms: 2, sizeSqm: 140, plotSqm: 450, parking: 2, furnishing: "unfurnished", completion: "completed",
    features: ["Renovated 2026", "Large compound", "New kitchen", "Solar backup"],
    description: [
      "A three-bedroom bungalow on a large compound in a planned Kubwa extension, bought and renovated by Therizo.",
      "Renovation included a new kitchen, bathrooms, roof sheets and a solar backup system.",
    ],
    photos: [P.e6, P.l4, P.k1, P.b3],
    lat: 9.1563, lng: 7.3388, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-10-20", registry: AGIS,
    lister: therizo, therizoOwned: true, featured: false, listedAt: "2026-10-22",
  }),
  build({
    id: "c3s8pu", slug: "5-bed-detached-duplex", title: "Five-bedroom contemporary duplex in Gwarinpa estate",
    city: "abuja", area: "gwarinpa", purpose: "buy", type: "detached-duplex", priceNgn: 310_000_000, pricePeriod: "total",
    bedrooms: 5, bathrooms: 6, sizeSqm: 450, plotSqm: 650, parking: 3, furnishing: "unfurnished", completion: "completed",
    features: ["Boys' quarters", "Rooftop lounge", "Fitted kitchen", "Gated close"],
    description: ["A contemporary five-bedroom duplex in a gated close off 6th Avenue, Gwarinpa, finished in 2025."],
    photos: [P.e5, P.l1, P.k3, P.b6, P.t3],
    lat: 9.1068, lng: 7.4142, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-11-30", registry: AGIS,
    lister: kestrel, therizoOwned: false, featured: false, listedAt: "2026-12-02",
  }),
  build({
    id: "n6b1xr", slug: "3-bed-terrace", title: "Three-bedroom terrace with boys' quarters in Gwarinpa",
    city: "abuja", area: "gwarinpa", purpose: "rent", type: "terrace", priceNgn: 6_000_000, pricePeriod: "per-year",
    bedrooms: 3, bathrooms: 4, sizeSqm: 200, parking: 2, furnishing: "unfurnished", completion: "completed",
    features: ["Boys' quarters", "Prepaid meter", "Borehole"],
    description: ["A three-bedroom terrace with boys' quarters in a quiet part of Gwarinpa, close to 3rd Avenue."],
    photos: [P.e9, P.l2, P.k6, P.b5],
    lat: 9.1041, lng: 7.4061, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-12-04", registry: AGIS,
    lister: amana, therizoOwned: false, featured: false, listedAt: "2026-12-05",
  }),
  build({
    id: "j4z9qe", slug: "4-bed-penthouse", title: "Four-bedroom penthouse with wraparound terrace in Maitama",
    city: "abuja", area: "maitama", purpose: "buy", type: "penthouse", priceNgn: 780_000_000, pricePeriod: "total",
    bedrooms: 4, bathrooms: 5, sizeSqm: 360, parking: 2, furnishing: "semi-furnished", completion: "completed",
    features: ["Wraparound terrace", "Private lift lobby", "Gym and pool", "24-hour power"],
    description: ["A top-floor penthouse with a wraparound terrace and a private lift lobby in a small block of eight apartments."],
    photos: [P.a2, P.l3, P.k3, P.b1, P.t3],
    lat: 9.0864, lng: 7.4902, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-11-08", registry: AGIS,
    lister: amana, therizoOwned: false, featured: false, listedAt: "2026-11-10",
  }),
  build({
    id: "e8w3gn", slug: "4-bed-terrace", title: "Four-bedroom terrace in a new Katampe Extension estate",
    city: "abuja", area: "katampe-extension", purpose: "buy", type: "terrace", priceNgn: 210_000_000, pricePeriod: "total",
    bedrooms: 4, bathrooms: 5, sizeSqm: 280, parking: 2, furnishing: "unfurnished", completion: "off-plan",
    features: ["Off-plan, completion Q3 2027", "Staged payments", "Smart-home wiring", "Estate gym"],
    description: [
      "An off-plan four-bedroom terrace in a new estate. Structural work is at roof level; completion is scheduled for the third quarter of 2027.",
      "For off-plan homes, Therizo verifies the developer's title over the estate land and the building approval, and re-inspects at each payment stage.",
    ],
    photos: [P.e11, P.l1, P.k4, P.b2],
    lat: 9.1162, lng: 7.4598, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-11-26", registry: AGIS,
    note: "Off-plan: building approval sighted; next inspection due at the plastering stage.",
    lister: kestrel, therizoOwned: false, featured: false, listedAt: "2026-11-28",
  }),
  build({
    id: "s5d7hv", slug: "2-bed-apartment", title: "Two-bedroom apartment for rent in Wuse 2",
    city: "abuja", area: "wuse-2", purpose: "rent", type: "apartment", priceNgn: 9_000_000, pricePeriod: "per-year",
    bedrooms: 2, bathrooms: 2, sizeSqm: 105, parking: 1, furnishing: "unfurnished", completion: "completed",
    features: ["Central location", "Backup power", "Secure parking"],
    description: ["A two-bedroom apartment on a quiet street in Wuse 2, close to Banex Plaza."],
    photos: [P.a8, P.l4, P.k1, P.b3],
    lat: 9.0771, lng: 7.4752, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-12-05", registry: AGIS,
    lister: owner, therizoOwned: false, featured: false, listedAt: "2026-12-06",
  }),
  build({
    id: "u1m6cy", slug: "600-sqm-residential-land", title: "600 m² residential plot in Lokogoma",
    city: "abuja", area: "lokogoma", purpose: "buy", type: "land", priceNgn: 45_000_000, pricePeriod: "total",
    plotSqm: 600, features: ["Dry, level land", "Access road", "Beacons in place"],
    description: ["A level 600 m² residential plot in an established part of Lokogoma with a graded access road."],
    photos: [P.p2, P.p4],
    lat: 8.9784, lng: 7.4531, titleType: "Right of Occupancy (R of O)", verifiedOn: "2026-11-19", registry: AGIS, land: true,
    lister: owner, therizoOwned: false, featured: false, listedAt: "2026-11-20",
  }),
  // Lagos and Port Harcourt (preview: these cities open after Abuja)
  build({
    id: "g2h8wt", slug: "4-bed-apartment", title: "Four-bedroom waterfront apartment in Ikoyi",
    city: "lagos", area: "ikoyi", purpose: "buy", type: "apartment", priceNgn: 690_000_000, pricePeriod: "total",
    bedrooms: 4, bathrooms: 5, sizeSqm: 300, parking: 2, furnishing: "unfurnished", completion: "completed",
    features: ["Lagoon views", "Pool and gym", "24-hour power", "Concierge"],
    description: ["A four-bedroom apartment with lagoon views in a serviced Ikoyi tower."],
    photos: [P.a5, P.l3, P.k3, P.b1, P.t5],
    lat: 6.4535, lng: 3.4402, titleType: "Governor's Consent", verifiedOn: "2026-11-24", registry: LAGOS_REG,
    lister: harbour, therizoOwned: false, featured: false, listedAt: "2026-11-26",
  }),
  build({
    id: "p9f4zs", slug: "4-bed-semi-detached-duplex", title: "Four-bedroom semi-detached duplex in Lekki Phase 1",
    city: "lagos", area: "lekki-phase-1", purpose: "buy", type: "semi-detached-duplex", priceNgn: 395_000_000, pricePeriod: "total",
    bedrooms: 4, bathrooms: 5, sizeSqm: 320, parking: 2, furnishing: "unfurnished", completion: "completed",
    features: ["Boys' quarters", "Fitted kitchen", "Close to Admiralty Way"],
    description: ["A four-bedroom semi-detached duplex on a quiet street off Admiralty Way."],
    photos: [P.e13, P.l2, P.k4, P.b6],
    lat: 6.4462, lng: 3.4751, titleType: "Governor's Consent", verifiedOn: "2026-11-27", registry: LAGOS_REG,
    lister: harbour, therizoOwned: false, featured: false, listedAt: "2026-11-29",
  }),
  build({
    id: "v3q7nk", slug: "3-bed-terrace", title: "Three-bedroom terrace in an Ajah estate",
    city: "lagos", area: "ajah", purpose: "buy", type: "terrace", priceNgn: 125_000_000, pricePeriod: "total",
    bedrooms: 3, bathrooms: 4, sizeSqm: 190, parking: 1, furnishing: "unfurnished", completion: "completed",
    features: ["Gated estate", "Excised and gazetted land", "Estate security"],
    description: ["A three-bedroom terrace in a gated estate off the Lekki–Epe expressway. Excision and gazette status confirmed."],
    photos: [P.e10, P.l4, P.k2, P.b3],
    lat: 6.4681, lng: 3.5712, titleType: "Certificate of Occupancy (C of O)", verifiedOn: "2026-12-01", registry: LAGOS_REG,
    lister: harbour, therizoOwned: false, featured: false, listedAt: "2026-12-03",
  }),
  build({
    id: "z6t2rd", slug: "4-bed-detached-duplex", title: "Four-bedroom detached duplex in GRA Phase 2",
    city: "port-harcourt", area: "gra-phase-2", purpose: "buy", type: "detached-duplex", priceNgn: 240_000_000, pricePeriod: "total",
    bedrooms: 4, bathrooms: 5, sizeSqm: 360, plotSqm: 700, parking: 3, furnishing: "unfurnished", completion: "completed",
    features: ["Boys' quarters", "Large compound", "Borehole"],
    description: ["A four-bedroom detached duplex on a large compound in GRA Phase 2."],
    photos: [P.e8, P.l1, P.k6, P.b2],
    lat: 4.8172, lng: 7.0023, titleType: "Governor's Consent", verifiedOn: "2026-11-22", registry: RIVERS_REG,
    lister: owner, therizoOwned: false, featured: false, listedAt: "2026-11-24",
  }),
];
