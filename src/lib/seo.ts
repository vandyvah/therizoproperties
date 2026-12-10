import type { Metadata } from "next";
import { SITE, absoluteUrl, addressLine } from "./site";
import type { Area, City, Listing } from "./types";
import { listingPath } from "./urls";
import { TYPE_LABEL } from "./format";
import { sizedPhoto } from "./photo-url";

/** Branded share image used by any page that has none of its own. */
export const DEFAULT_SHARE_IMAGE = "/og/og-default.jpg";

/** Search engines show about 155-160 characters of a description; longer ones are cut at a word, not mid-word. */
export function clipDescription(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:·–-]+$/, "")}…`;
}

export function pageMetadata({
  title,
  description,
  path,
  image,
  noindex = false,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  noindex?: boolean;
  type?: "website" | "article";
}): Metadata {
  description = clipDescription(description);
  const url = absoluteUrl(path);
  // A page's openGraph replaces the layout's, so every page carries an image: its own or the default.
  const shareImage = image ?? DEFAULT_SHARE_IMAGE;
  const images = [{ url: shareImage, width: 1200, height: 630 }];
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url, siteName: SITE.alternateName, locale: "en_NG", type, images },
    twitter: { card: "summary_large_image", title, description, images: [shareImage] },
  };
}

// ── schema.org ───────────────────────────────────────────────────────────

type Json = Record<string, unknown>;

const ORG_ID = `${SITE.url}/#organization`;

export function organizationSchema(): Json {
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "RealEstateAgent"],
    "@id": ORG_ID,
    name: SITE.legalName,
    legalName: SITE.legalName,
    foundingDate: SITE.incorporated,
    identifier: { "@type": "PropertyValue", propertyID: "CAC RC number", value: SITE.rcNumber },
    founder: { "@type": "Person", name: SITE.founder.name, jobTitle: SITE.founder.role },
    employee: [{ "@type": "Person", name: SITE.ceo.name, jobTitle: SITE.ceo.role }],
    alternateName: [SITE.alternateName, SITE.name],
    url: SITE.url,
    logo: absoluteUrl("/brand/therizo-square-light-1024.png"),
    image: absoluteUrl("/og/og-default.jpg"),
    description: SITE.description,
    slogan: SITE.tagline,
    telephone: SITE.phone,
    email: SITE.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.street,
      addressLocality: SITE.address.locality,
      addressRegion: SITE.address.region,
      addressCountry: SITE.address.country,
    },
    areaServed: [
      { "@type": "City", name: "Abuja" },
      { "@type": "City", name: "Lagos" },
      { "@type": "City", name: "Port Harcourt" },
    ],
    knowsAbout: ["Property title verification in Nigeria", "Certificate of Occupancy", "Governor's Consent", "AGIS land search", "Diaspora property buying"],
    sameAs: SITE.sameAs,
  };
}

export function websiteSchema(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE.url}/#website`,
    name: SITE.alternateName,
    url: SITE.url,
    publisher: { "@id": ORG_ID },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/properties?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

export function faqSchema(faqs: { q: string; a: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function articleSchema(a: { title: string; description: string; path: string; author: string; datePublished: string; dateModified: string; image?: string }): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    mainEntityOfPage: absoluteUrl(a.path),
    author: { "@type": "Organization", name: a.author, url: SITE.url },
    publisher: { "@id": ORG_ID },
    datePublished: a.datePublished,
    dateModified: a.dateModified,
    ...(a.image ? { image: a.image } : {}),
  };
}

/** schema.org Dataset for the price report: what was measured, where, when and by whom. */
export function datasetSchema(d: { name: string; description: string; path: string; cityName: string; asOf: string; dateModified: string; variables: string[]; isSample?: boolean }): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: d.name,
    description: d.description,
    url: absoluteUrl(d.path),
    creator: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    isAccessibleForFree: true,
    license: absoluteUrl("/terms"),
    temporalCoverage: d.asOf,
    dateModified: d.dateModified,
    spatialCoverage: { "@type": "Place", name: `${d.cityName}, Nigeria` },
    variableMeasured: d.variables,
    measurementTechnique: "Median and interquartile range of asking prices of verified, live listings on Therizo",
    ...(d.isSample ? { keywords: ["sample data"] } : {}),
  };
}

export function howToSchema(h: { name: string; description: string; steps: { name: string; text: string }[] }): Json {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: h.name,
    description: h.description,
    step: h.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.name, text: s.text })),
  };
}

export function placeSchema(area: Area, city: City, path: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Place",
    name: `${area.name}, ${city.name}`,
    description: area.summary,
    url: absoluteUrl(path),
    geo: { "@type": "GeoCoordinates", latitude: area.lat, longitude: area.lng },
    containedInPlace: { "@type": "City", name: city.name, address: { "@type": "PostalAddress", addressRegion: city.state, addressCountry: "NG" } },
  };
}

const ACCOMMODATION: Record<Listing["type"], string> = {
  "detached-duplex": "SingleFamilyResidence",
  "semi-detached-duplex": "House",
  terrace: "House",
  apartment: "Apartment",
  penthouse: "Apartment",
  bungalow: "SingleFamilyResidence",
  land: "Place",
};

export function listingSchema(l: Listing, areaName: string, cityName: string): Json {
  const url = absoluteUrl(listingPath(l));
  const item: Json = {
    "@type": ACCOMMODATION[l.type],
    name: `${TYPE_LABEL[l.type]} in ${areaName}, ${cityName}`,
    address: { "@type": "PostalAddress", addressLocality: `${areaName}, ${cityName}`, addressCountry: "NG" },
    geo: { "@type": "GeoCoordinates", latitude: l.lat, longitude: l.lng },
    ...(l.bedrooms ? { numberOfBedrooms: l.bedrooms, numberOfRooms: l.bedrooms } : {}),
    ...(l.bathrooms ? { numberOfBathroomsTotal: l.bathrooms } : {}),
    ...(l.sizeSqm ? { floorSize: { "@type": "QuantitativeValue", value: l.sizeSqm, unitCode: "MTK" } } : {}),
    ...(l.type === "land" && l.plotSqm ? { additionalProperty: { "@type": "PropertyValue", name: "Plot size (m²)", value: l.plotSqm } } : {}),
  };
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: l.title,
    description: l.description.join(" "),
    url,
    datePosted: l.listedAt,
    image: l.photos.slice(0, 4).map((p) => sizedPhoto(p.src, { w: 1200 })),
    about: item,
    offers: {
      "@type": "Offer",
      price: l.priceNgn,
      priceCurrency: "NGN",
      availability: "https://schema.org/InStock",
      businessFunction: l.purpose === "rent" ? "http://purl.org/goodrelations/v1#LeaseOut" : "http://purl.org/goodrelations/v1#Sell",
      ...(l.purpose === "rent"
        ? { priceSpecification: { "@type": "UnitPriceSpecification", price: l.priceNgn, priceCurrency: "NGN", unitText: "year" } }
        : {}),
      // A private owner is never named, here or on the page.
      ...(l.therizoOwned ? { offeredBy: { "@id": ORG_ID } } : l.lister.type === "owner" ? {} : { offeredBy: { "@type": "Organization", name: l.lister.name } }),
    },
  };
}

export function localBusinessLine() {
  return `${SITE.legalName}, ${addressLine()}. Phone ${SITE.phone}. Email ${SITE.email}.`;
}
