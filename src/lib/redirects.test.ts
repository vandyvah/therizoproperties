import { describe, expect, it } from "vitest";
import { GONE_PATHS, REDIRECTS } from "./redirects";
import { CITIES, AREAS } from "@/data/places";
import { GUIDES } from "@/content/guides";

// The 18 URLs in the old site's sitemap.xml (inspected 2026-12-09).
const OLD_SITEMAP = [
  "/", "/properties", "/blog", "/calculator", "/calculator/advanced", "/our-standard", "/team", "/contact",
  "/materials-supply", "/guides/title-verification", "/guides/buyer-guide", "/guides/roi-methodology", "/press",
  "/locations/lagos", "/locations/abuja", "/locations/port-harcourt", "/submit-property", "/abuja-starter-kit",
];

// Pages that exist in the new app (static routes plus generated ones).
const NEW_ROUTES = new Set([
  "/", "/properties", "/how-we-verify", "/list-your-property", "/sell-to-therizo", "/therizo-owned", "/areas",
  "/guides", "/diaspora", "/about", "/press", "/contact", "/faq", "/privacy", "/terms", "/report-fraud",
  "/unsubscribe", "/tools/roi-calculator", "/materials-supply", "/command-center", "/account/favourites",
  ...CITIES.map((c) => `/properties/${c.slug}`),
  ...AREAS.map((a) => `/properties/${a.city}/${a.slug}`),
  ...GUIDES.map((g) => `/guides/${g.slug}`),
]);

/** Minimal matcher for the patterns used in REDIRECTS (:param and :path*). */
function resolve(path: string): string {
  for (const r of REDIRECTS) {
    const re = new RegExp(`^${r.source.replace(/:path\*/g, "(?<path>.*)").replace(/:(\w+)/g, "(?<$1>[^/]+)")}$`);
    const m = path.match(re);
    if (m) {
      let dest = r.destination;
      for (const [k, v] of Object.entries(m.groups ?? {})) dest = dest.replace(`:${k}`, v ?? "");
      return dest;
    }
  }
  return path;
}

describe("old URL redirect map", () => {
  it("uses 301 everywhere", () => {
    expect(REDIRECTS.every((r) => r.statusCode === 301)).toBe(true);
  });
  it("has unique sources", () => {
    const s = REDIRECTS.map((r) => r.source);
    expect(new Set(s).size).toBe(s.length);
  });
  it("sends every old sitemap URL to a live page in one hop", () => {
    for (const old of OLD_SITEMAP) {
      const dest = resolve(old).split("#")[0]!;
      expect(NEW_ROUTES.has(dest), `${old} → ${dest}`).toBe(true);
      expect(resolve(dest)).toBe(dest); // no chains
    }
  });
  it("maps old programmatic invest pages to area pages", () => {
    expect(resolve("/invest/maitama/rental-yield")).toBe("/properties/abuja/maitama");
    expect(resolve("/invest/lekki/short-let")).toBe("/properties/lagos/lekki-phase-1");
    expect(resolve("/invest/unknown/x")).toBe("/areas");
  });
  it("never redirects a retired path (those return 410)", () => {
    for (const g of GONE_PATHS) expect(resolve(g)).toBe(g);
  });
});
