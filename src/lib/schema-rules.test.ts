/**
 * Structured-data rules: every JSON-LD block the site emits must be valid JSON,
 * name a schema.org type, use absolute https URLs, and carry the properties
 * Google's rich-result guidelines require for its type. Built from the real
 * content (guides, areas, sample listings, price report), so new content is
 * checked too.
 */
import { describe, expect, it } from "vitest";
import { GUIDES } from "@/content/guides";
import { DIASPORA } from "@/content/diaspora";
import { AREAS, getCity } from "@/data/places";
import { SAMPLE_LISTINGS } from "@/data/sample-listings";
import {
  articleSchema, breadcrumbSchema, datasetSchema, faqSchema, howToSchema, listingSchema, organizationSchema, placeSchema, websiteSchema,
} from "./seo";
import { computePriceReport, headline, reportFaqs, reportPath } from "./price-report";
import { guidePath, areaPath } from "./urls";

type J = Record<string, unknown>;

/** Walks a JSON-LD object and collects problems that apply to every type. */
function generalProblems(node: unknown, path = "$", out: string[] = []): string[] {
  if (node === undefined) out.push(`${path} is undefined`);
  else if (node === null) out.push(`${path} is null`);
  else if (typeof node === "string") {
    if (!node.trim()) out.push(`${path} is an empty string`);
    if (/^https?:\/\//.test(node) && !node.startsWith("https://") && !node.startsWith("http://purl.org/goodrelations/")) out.push(`${path} is not https: ${node}`);
    if (/^\/[a-z]/.test(node) && /(url|item|image|logo|mainEntityOfPage)/i.test(path)) out.push(`${path} is a relative URL: ${node}`);
  } else if (typeof node === "number") {
    if (!Number.isFinite(node)) out.push(`${path} is not a finite number`);
  } else if (Array.isArray(node)) node.forEach((v, i) => generalProblems(v, `${path}[${i}]`, out));
  else if (typeof node === "object") for (const [k, v] of Object.entries(node)) generalProblems(v, `${path}.${k}`, out);
  return out;
}

function expectValid(s: J, label: string) {
  expect(JSON.parse(JSON.stringify(s)), `${label}: survives JSON`).toEqual(s);
  expect(s["@context"], `${label}: @context`).toBe("https://schema.org");
  expect(s["@type"], `${label}: @type`).toBeTruthy();
  expect(generalProblems(s), label).toEqual([]);
}

const isoDate = /^\d{4}-\d{2}-\d{2}/;

describe("site-wide schema", () => {
  it("Organization and WebSite are complete", () => {
    const o = organizationSchema();
    expectValid(o, "organization");
    for (const k of ["name", "url", "logo", "telephone", "email", "address"]) expect(o[k], k).toBeTruthy();
    expectValid(websiteSchema(), "website");
  });
});

describe("guides", () => {
  it.each(GUIDES.map((g) => [g.slug, g] as const))("%s: Article, FAQ, HowTo and breadcrumbs are valid", (_, g) => {
    const a = articleSchema({ title: g.title, description: g.description, path: guidePath(g.slug), author: g.author, datePublished: g.published, dateModified: g.updated });
    expectValid(a, "article");
    expect(String(a.headline).length, "headline ≤ 110 characters").toBeLessThanOrEqual(110);
    expect(String(a.datePublished)).toMatch(isoDate);
    expect(String(a.dateModified)).toMatch(isoDate);
    const f = faqSchema(g.faqs);
    expectValid(f, "faq");
    for (const q of f.mainEntity as J[]) {
      expect(q.name).toBeTruthy();
      expect((q.acceptedAnswer as J).text).toBeTruthy();
    }
    if (g.steps) {
      const h = howToSchema({ name: g.title, description: g.shortAnswer, steps: g.steps });
      expectValid(h, "howto");
      expect((h.step as J[]).map((s) => s.position)).toEqual(g.steps.map((_, i) => i + 1));
    }
  });

  it("diaspora pages have valid FAQs", () => {
    // Each diaspora page marks up its question and short answer, as the page does.
    for (const d of DIASPORA) expectValid(faqSchema([{ q: `How can I buy property in Nigeria from ${d.country}?`, a: d.shortAnswer }]), d.slug);
  });
});

describe("places and listings", () => {
  it("every area has a valid Place with coordinates", () => {
    for (const a of AREAS) {
      const s = placeSchema(a, getCity(a.city)!, areaPath(a.city, a.slug));
      expectValid(s, a.slug);
      const geo = s.geo as { latitude: number; longitude: number };
      expect(Math.abs(geo.latitude), a.slug).toBeLessThan(15); // Nigeria lies between about 4° and 14° N
      expect(geo.longitude, a.slug).toBeGreaterThan(2);
    }
  });

  it("every listing has a valid RealEstateListing with a priced offer", () => {
    for (const l of SAMPLE_LISTINGS) {
      const s = listingSchema(l, l.area, l.city);
      expectValid(s, l.id);
      const offer = s.offers as J;
      expect(offer.price, l.id).toBeGreaterThan(0);
      expect(offer.priceCurrency).toBe("NGN");
      expect(String(s.datePosted)).toMatch(isoDate);
      expect((s.image as string[]).length, l.id).toBeGreaterThan(0);
    }
  });

  it("never names a private owner", () => {
    const owner = { ...SAMPLE_LISTINGS[0]!, therizoOwned: false, lister: { ...SAMPLE_LISTINGS[0]!.lister, type: "owner" as const, name: "Private owner" } };
    expect(JSON.stringify(listingSchema(owner, "Gwarinpa", "Abuja"))).not.toContain("Private owner");
  });

  it("breadcrumbs number their items from 1 with absolute URLs", () => {
    const b = breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Properties", path: "/properties" }]);
    expectValid(b, "breadcrumbs");
    expect((b.itemListElement as J[]).map((i) => i.position)).toEqual([1, 2]);
  });
});

describe("price report", () => {
  const r = computePriceReport(SAMPLE_LISTINGS, "abuja");
  it("is a valid Dataset with a usable description", () => {
    const d = datasetSchema({ name: "Abuja property price report (Therizo)", description: headline(r, "today"), path: reportPath("abuja"), cityName: "Abuja", asOf: r.asOf, dateModified: r.asOf, variables: ["Median asking price"], isSample: r.isSample });
    expectValid(d, "dataset");
    const len = String(d.description).length;
    expect(len, "Google wants 50 to 5000 characters").toBeGreaterThanOrEqual(50);
    expect(len).toBeLessThanOrEqual(5000);
  });
  it("has valid FAQs", () => expectValid(faqSchema(reportFaqs(r, "today")), "report faq"));
});
