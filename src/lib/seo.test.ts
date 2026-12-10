import { describe, expect, it } from "vitest";
import { GUIDES } from "@/content/guides";
import { DIASPORA } from "@/content/diaspora";
import { SAMPLE_LISTINGS } from "@/data/sample-listings";
import { clipDescription, listingSchema, organizationSchema } from "./seo";
import { SITE } from "./site";
import { renderIndex, renderUrlset, sitemapEntries } from "./sitemap";

const words = (s: string) => s.trim().split(/\s+/).length;

describe("AEO: short answers", () => {
  it("every guide opens with a 40–60 word direct answer", () => {
    for (const g of GUIDES) expect(words(g.shortAnswer), g.slug).toBeGreaterThanOrEqual(40);
    for (const g of GUIDES) expect(words(g.shortAnswer), g.slug).toBeLessThanOrEqual(60);
  });
  it("diaspora pages do too", () => {
    for (const d of DIASPORA) {
      expect(words(d.shortAnswer), d.slug).toBeGreaterThanOrEqual(40);
      expect(words(d.shortAnswer), d.slug).toBeLessThanOrEqual(60);
    }
  });
  it("guides have authorship, dates and FAQs, and valid related links", () => {
    const slugs = new Set(GUIDES.map((g) => g.slug));
    for (const g of GUIDES) {
      expect(g.author).toBeTruthy();
      expect(g.updated >= g.published).toBe(true);
      expect(g.faqs.length).toBeGreaterThan(0);
      for (const r of g.related) expect(slugs.has(r), `${g.slug} → ${r}`).toBe(true);
    }
  });
});

describe("structured data", () => {
  it("organization schema carries consistent NAP", () => {
    const o = organizationSchema() as { telephone: string; email: string; address: { streetAddress: string } };
    expect(o.telephone).toBe(SITE.phone);
    expect(o.email).toBe(SITE.email);
    expect(o.address.streetAddress).toBe(SITE.address.street);
  });
  it("listing schema has offer, geo and an absolute URL", () => {
    const l = SAMPLE_LISTINGS[0]!;
    const s = listingSchema(l, "Maitama", "Abuja") as { offers: { price: number; priceCurrency: string }; about: { geo: { latitude: number } }; url: string };
    expect(s.offers.priceCurrency).toBe("NGN");
    expect(s.offers.price).toBe(l.priceNgn);
    expect(s.about.geo.latitude).toBe(l.lat);
    expect(s.url.startsWith("https://")).toBe(true);
  });
});

describe("sitemaps", () => {
  it("index lists every sitemap", () => {
    const xml = renderIndex();
    for (const n of ["pages", "listings", "areas", "guides", "reports"]) expect(xml).toContain(`/sitemaps/${n}.xml`);
  });
  it("escapes XML and includes listing images", async () => {
    const entries = await sitemapEntries("listings");
    expect(entries.length).toBeGreaterThan(0);
    expect(entries[0]!.images!.length).toBeGreaterThan(0);
    expect(renderUrlset([{ loc: "https://x.test/a?b=1&c=2" }])).toContain("a?b=1&amp;c=2");
  });
});

describe("meta descriptions", () => {
  it("are clipped at a word to 158 characters", () => {
    const long = "Verified 4-bed duplex in Gwarinpa, Abuja. ".repeat(8);
    const c = clipDescription(long);
    expect(c.length).toBeLessThanOrEqual(158);
    expect(c.endsWith("…")).toBe(true);
    expect(long.startsWith(c.slice(0, -1))).toBe(true);
    expect(clipDescription("Short and fine.")).toBe("Short and fine.");
  });
});
