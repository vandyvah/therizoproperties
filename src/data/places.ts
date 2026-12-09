import type { Area, City, CitySlug } from "@/lib/types";

/**
 * Cities and areas. Coordinates are area centroids (approximate), used for maps
 * and geo schema. Editorial text is Therizo's own and is moved into the
 * database (areas table) in Phase 2.
 */
export const CITIES: City[] = [
  {
    slug: "abuja",
    name: "Abuja",
    state: "Federal Capital Territory",
    lat: 9.0765,
    lng: 7.3986,
    status: "live",
    intro:
      "Nigeria's planned capital and Therizo's launch market. Land in the FCT is administered centrally through AGIS, which makes title checks more systematic than in most states — but forged allocation papers and double sales still happen, so every listing here is searched at the registry before it goes live.",
  },
  {
    slug: "lagos",
    name: "Lagos",
    state: "Lagos State",
    lat: 6.4541,
    lng: 3.4241,
    status: "coming-soon",
    intro:
      "Nigeria's commercial centre and deepest property market. Titles run through the Lagos State Land Registry at Alausa; family (omo-onile) land, excision and gazette status are the common traps. Verified Lagos listings open after Abuja.",
  },
  {
    slug: "port-harcourt",
    name: "Port Harcourt",
    state: "Rivers State",
    lat: 4.8156,
    lng: 7.0498,
    status: "coming-soon",
    intro:
      "The Rivers State capital and centre of Nigeria's oil and gas services. Titles run through the Rivers State Ministry of Lands and Survey, with Governor's Consent required on transfers. Verified Port Harcourt listings open after Lagos.",
  },
];

const ABUJA_TITLE =
  "Abuja land is held under a Statutory Right of Occupancy granted by the FCT Minister and recorded at AGIS (Abuja Geographic Information Systems). Look for a Certificate of Occupancy (C of O) or a recertified R of O, and for Minister's Consent on any transfer. A registry search should match the plot number, file number and current holder.";

const LAGOS_TITLE =
  "Lagos titles are recorded at the Lagos State Land Registry. Ask for a C of O or Governor's Consent; for estates on family land, confirm excision and gazette status. A registry search should confirm the survey coordinates are free from government acquisition.";

const PH_TITLE =
  "Port Harcourt titles are handled by the Rivers State Ministry of Lands and Survey. Transfers require Governor's Consent. Check the survey plan against the ministry's records and confirm there is no pending acquisition or family dispute.";

export const AREAS: Area[] = [
  // ── Abuja ─────────────────────────────────────────────────────────
  {
    slug: "maitama",
    city: "abuja",
    name: "Maitama",
    lat: 9.088,
    lng: 7.4935,
    character: "Embassies, large plots, quiet streets",
    summary: "Abuja's most established prime district: large detached homes on generous plots, close to the diplomatic zone.",
    overview: [
      "Maitama sits north of the Central Business District and is home to embassies, senior government residences and many of the city's largest private homes. Plots are generous and streets are quiet, which is why the area commands the highest prices in Abuja.",
      "Stock is mostly older detached houses on large plots, with a steady flow of rebuilds and a smaller number of serviced apartments. Buyers here are typically owner-occupiers, embassies and corporate tenants on long leases.",
    ],
    amenities: ["Diplomatic zone", "Maitama District Hospital", "Transcorp Hilton nearby", "Millennium Park", "International schools"],
    titleNotes: ABUJA_TITLE,
  },
  {
    slug: "asokoro",
    city: "abuja",
    name: "Asokoro",
    lat: 9.043,
    lng: 7.532,
    character: "Secure, elevated, close to the Presidential Villa",
    summary: "A secure, elevated district on the eastern edge of the city, with large homes and strong security presence.",
    overview: [
      "Asokoro rises to the east of the Three Arms Zone and is one of the most secure districts in the country. It is popular with senior officials and executives who value privacy.",
      "Expect large detached homes, some on hillside plots with views across the city. Transactions are fewer and larger than in other districts.",
    ],
    amenities: ["Asokoro District Hospital", "Close to the Three Arms Zone", "Hillside views", "Quick access to the airport road"],
    titleNotes: ABUJA_TITLE,
  },
  {
    slug: "wuse-2",
    city: "abuja",
    name: "Wuse 2",
    lat: 9.079,
    lng: 7.473,
    character: "Restaurants, offices, rental demand",
    summary: "Central, busy and well served: apartments and terraces close to Abuja's best restaurants and offices.",
    overview: [
      "Wuse 2 is Abuja's commercial and social heart, packed with restaurants, offices and shopping along Aminu Kano Crescent and Adetokunbo Ademola Crescent.",
      "Apartments and terraces dominate, and rental demand from professionals and short-stay visitors is consistently strong.",
    ],
    amenities: ["Banex Plaza", "Aminu Kano Crescent restaurants", "Central location", "Short commute to the CBD"],
    titleNotes: ABUJA_TITLE,
  },
  {
    slug: "katampe-extension",
    city: "abuja",
    name: "Katampe Extension",
    lat: 9.118,
    lng: 7.462,
    character: "Newer estates, hill views, family homes",
    summary: "A newer district of modern estates and semi-detached duplexes on the hills north of Maitama.",
    overview: [
      "Katampe Extension has grown quickly over the last decade into a district of gated estates and modern duplexes, many with views over the city.",
      "Much stock is developer-built, so checking the developer's title over the estate land — not just the house — matters here.",
    ],
    amenities: ["Gated estates", "Close to Maitama and Jahi", "Hill views", "Newer road network"],
    titleNotes: ABUJA_TITLE,
  },
  {
    slug: "guzape",
    city: "abuja",
    name: "Guzape",
    lat: 9.017,
    lng: 7.51,
    character: "Hillside plots, new luxury builds",
    summary: "A hilly district south of Asokoro where new luxury homes are being built on hillside plots.",
    overview: [
      "Guzape is one of Abuja's newer premium districts, with dramatic hillside plots and a growing number of contemporary homes.",
      "Infrastructure is still being completed in parts of the district, so serviced plots and completed estates carry a premium over unserviced land.",
    ],
    amenities: ["Hillside views", "New luxury estates", "Close to Asokoro", "Lower density"],
    titleNotes: ABUJA_TITLE,
  },
  {
    slug: "jabi",
    city: "abuja",
    name: "Jabi",
    lat: 9.07,
    lng: 7.425,
    character: "Lake, mall, modern apartments",
    summary: "A central district around Jabi Lake with modern apartments, offices and Abuja's best-known mall.",
    overview: [
      "Jabi is built around Jabi Lake and Jabi Lake Mall and is popular with young professionals who want a central address.",
      "Expect modern apartment blocks and terraces, with good rental demand and shorter commutes to Wuse and the CBD.",
    ],
    amenities: ["Jabi Lake Mall", "Jabi Lake park", "Central location", "Offices nearby"],
    titleNotes: ABUJA_TITLE,
  },
  {
    slug: "gwarinpa",
    city: "abuja",
    name: "Gwarinpa",
    lat: 9.108,
    lng: 7.41,
    character: "Large estate, family homes, good value",
    summary: "One of Africa's largest housing estates: family terraces and duplexes at prices well below the central districts.",
    overview: [
      "Gwarinpa is a vast planned estate north-west of the city centre, laid out on numbered avenues. It offers family homes at prices well below Maitama or Wuse.",
      "Because the estate is so large, values vary by avenue and by whether a home is inside a smaller gated estate. Access to the Kubwa expressway shapes commuting times.",
    ],
    amenities: ["Shops and markets along 1st and 3rd Avenue", "Schools", "Kubwa expressway access", "Family-friendly streets"],
    titleNotes: ABUJA_TITLE,
  },
  {
    slug: "life-camp",
    city: "abuja",
    name: "Life Camp",
    lat: 9.08,
    lng: 7.405,
    character: "Established neighbourhood, between Jabi and Gwarinpa",
    summary: "An established residential area between Jabi and Gwarinpa with a mix of estates and standalone homes.",
    overview: [
      "Life Camp sits between Jabi and Gwarinpa and offers a mix of older standalone homes and newer estates.",
      "It suits buyers who want to be closer to the centre than Gwarinpa without paying Jabi prices.",
    ],
    amenities: ["Close to Jabi and Gwarinpa", "Mixed estates", "Schools"],
    titleNotes: ABUJA_TITLE,
  },
  {
    slug: "lokogoma",
    city: "abuja",
    name: "Lokogoma",
    lat: 8.98,
    lng: 7.45,
    character: "Growing district, first-time buyers",
    summary: "A fast-growing district south of the city with estates aimed at first-time buyers and young families.",
    overview: [
      "Lokogoma has grown rapidly with developer estates offering terraces and semi-detached homes at entry-level prices for Abuja.",
      "Estate title and road access vary a lot from estate to estate, which makes independent verification especially important.",
    ],
    amenities: ["New estates", "Close to Apo and Gudu", "Entry-level prices"],
    titleNotes: ABUJA_TITLE,
  },
  {
    slug: "kubwa",
    city: "abuja",
    name: "Kubwa",
    lat: 9.155,
    lng: 7.34,
    character: "Satellite town, affordable, busy expressway",
    summary: "A large satellite town north-west of the city with affordable homes along the Kubwa expressway.",
    overview: [
      "Kubwa is one of Abuja's biggest satellite towns and offers some of the most affordable homes within commuting distance of the city.",
      "Values depend heavily on distance from the expressway and on whether a home sits inside a planned extension.",
    ],
    amenities: ["Kubwa expressway", "Markets", "Affordable rents", "Rail station nearby"],
    titleNotes: ABUJA_TITLE,
  },
  // ── Lagos ─────────────────────────────────────────────────────────
  {
    slug: "ikoyi",
    city: "lagos",
    name: "Ikoyi",
    lat: 6.452,
    lng: 3.435,
    character: "Prime, waterfront, established",
    summary: "Lagos' most established prime district: waterfront apartments and large homes close to Victoria Island.",
    overview: [
      "Ikoyi is the city's long-standing prime address, with leafy old streets in Old Ikoyi and modern high-rise apartments along Banana Island and the waterfront.",
      "Prices are among the highest in Africa, and many transactions are priced in dollars between the parties even though Therizo displays naira.",
    ],
    amenities: ["Banana Island", "Waterfront", "Close to Victoria Island", "Clubs and international schools"],
    titleNotes: LAGOS_TITLE,
  },
  {
    slug: "lekki-phase-1",
    city: "lagos",
    name: "Lekki Phase 1",
    lat: 6.447,
    lng: 3.473,
    character: "Busy, popular, strong rental demand",
    summary: "A busy, popular district of terraces and apartments with strong rental demand from professionals.",
    overview: [
      "Lekki Phase 1 is one of the most liquid residential markets in Lagos, popular with professionals and returning diaspora.",
      "Terraces and serviced apartments dominate, and short-let demand is strong.",
    ],
    amenities: ["Admiralty Way", "Shops and restaurants", "Lekki–Ikoyi Link Bridge"],
    titleNotes: LAGOS_TITLE,
  },
  {
    slug: "victoria-island",
    city: "lagos",
    name: "Victoria Island",
    lat: 6.428,
    lng: 3.422,
    character: "Business district, high-rise living",
    summary: "The city's business district, with high-rise apartments close to offices, hotels and the beach.",
    overview: [
      "Victoria Island is the business heart of Lagos, with corporate offices, hotels and high-rise apartments.",
      "Apartments here attract corporate tenants on long leases.",
    ],
    amenities: ["Offices and hotels", "Eko Atlantic nearby", "Restaurants"],
    titleNotes: LAGOS_TITLE,
  },
  {
    slug: "ajah",
    city: "lagos",
    name: "Ajah",
    lat: 6.467,
    lng: 3.57,
    character: "Growing corridor, family estates",
    summary: "A fast-growing corridor along the Lekki–Epe expressway with family estates at lower prices.",
    overview: [
      "Ajah and the wider Lekki–Epe corridor offer estates of terraces and semi-detached homes at prices well below Lekki Phase 1.",
      "Much of the land here was family land, so excision and gazette checks matter.",
    ],
    amenities: ["Lekki–Epe expressway", "New estates", "Schools"],
    titleNotes: LAGOS_TITLE,
  },
  // ── Port Harcourt ─────────────────────────────────────────────────
  {
    slug: "gra-phase-2",
    city: "port-harcourt",
    name: "GRA Phase 2",
    lat: 4.815,
    lng: 7.0,
    character: "Established, central, family homes",
    summary: "Port Harcourt's best-known residential district, with established family homes and apartments.",
    overview: [
      "GRA Phase 2 is one of Port Harcourt's most established and sought-after residential districts, close to restaurants and offices.",
      "Stock is a mix of older family homes and newer apartment blocks.",
    ],
    amenities: ["Restaurants and hotels", "Close to the city centre", "Established streets"],
    titleNotes: PH_TITLE,
  },
];

export const getCity = (slug: string) => CITIES.find((c) => c.slug === slug);
export const getArea = (city: string, slug: string) => AREAS.find((a) => a.city === city && a.slug === slug);
export const areasIn = (city: CitySlug) => AREAS.filter((a) => a.city === city);
export const isCitySlug = (s: string): s is CitySlug => CITIES.some((c) => c.slug === s);
