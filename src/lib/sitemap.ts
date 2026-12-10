import { AREAS, CITIES } from "@/data/places";
import { GUIDES } from "@/content/guides";
import { DIASPORA } from "@/content/diaspora";
import { AREA_INDEX_MIN_LISTINGS, getAllListings } from "./listings";
import { absoluteUrl } from "./site";
import { areaPath, cityPath, guidePath, listingPath } from "./urls";
import { computePriceReport, editionPath, reportPath } from "./price-report";
import { listEditions } from "./price-report-store";
import { sizedPhoto } from "./photo-url";

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
  images?: { loc: string; title?: string }[];
}

export const SITEMAP_NAMES = ["pages", "listings", "areas", "guides", "reports"] as const;
export type SitemapName = (typeof SITEMAP_NAMES)[number];

const today = () => new Date().toISOString().slice(0, 10);

const STATIC_PAGES = [
  "/", "/properties", "/how-we-verify", "/list-your-property", "/sell-to-therizo", "/therizo-owned",
  "/areas", "/guides", "/reports", "/diaspora", "/about", "/press", "/contact", "/faq", "/report-fraud",
  "/tools/roi-calculator", "/materials-supply", "/privacy", "/terms",
];

export async function sitemapEntries(name: SitemapName): Promise<SitemapEntry[]> {
  const listings = await getAllListings();
  switch (name) {
    case "pages":
      return [
        ...STATIC_PAGES.map((p) => ({ loc: absoluteUrl(p), lastmod: today() })),
        ...DIASPORA.map((d) => ({ loc: absoluteUrl(`/diaspora/${d.slug}`) })),
      ];
    case "listings":
      return listings.map((l) => ({
        loc: absoluteUrl(listingPath(l)),
        lastmod: l.updatedAt,
        images: l.photos.slice(0, 5).map((p) => ({ loc: sizedPhoto(p.src, { w: 1600, q: 75 }), title: p.alt })),
      }));
    case "areas": {
      // Only areas with enough live listings to be useful (no thin pages).
      const areas = AREAS.filter((a) => listings.filter((l) => l.city === a.city && l.area === a.slug).length >= AREA_INDEX_MIN_LISTINGS);
      return [
        ...CITIES.map((c) => ({ loc: absoluteUrl(cityPath(c.slug)), lastmod: today() })),
        ...areas.map((a) => ({ loc: absoluteUrl(areaPath(a.city, a.slug)), lastmod: today() })),
      ];
    }
    case "guides":
      return GUIDES.map((g) => ({ loc: absoluteUrl(guidePath(g.slug)), lastmod: g.updated }));
    case "reports": {
      // Only reports with real, publishable figures: sample figures stay out of search engines.
      const out: SitemapEntry[] = [];
      for (const c of CITIES.filter((x) => x.status === "live")) {
        const r = computePriceReport(listings, c.slug);
        if (r.isSample || !r.homesForSale.median) continue;
        out.push({ loc: absoluteUrl(reportPath(c.slug)), lastmod: r.asOf });
        for (const e of await listEditions(c.slug)) out.push({ loc: absoluteUrl(editionPath(c.slug, e.edition)), lastmod: e.publishedAt.slice(0, 10) });
      }
      return out;
    }
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderUrlset(entries: SitemapEntry[]): string {
  const body = entries
    .map((e) => {
      const images = (e.images ?? [])
        .map((i) => `<image:image><image:loc>${esc(i.loc)}</image:loc>${i.title ? `<image:title>${esc(i.title)}</image:title>` : ""}</image:image>`)
        .join("");
      return `<url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}${images}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`;
}

export function renderIndex(): string {
  const items = SITEMAP_NAMES.map((n) => `<sitemap><loc>${absoluteUrl(`/sitemaps/${n}.xml`)}</loc><lastmod>${today()}</lastmod></sitemap>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}
