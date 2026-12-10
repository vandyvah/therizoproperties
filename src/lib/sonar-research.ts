import { z } from "zod";

/**
 * The format Claude's research in chat is loaded in (Command Center → Sonar → Load research).
 * Every find needs the public page it came from and the time it was found. A contact is
 * accepted only with the URL of the page where the owner or agent published it for this sale.
 * Photos are never part of a find: owners supply their own after consent.
 */
const url = z.string().trim().url().refine((u) => /^https?:\/\//i.test(u), "must start with http(s)://");
const when = z.string().trim().refine((s) => !Number.isNaN(Date.parse(s)), "must be a date/time, e.g. 2026-12-10T09:30:00Z")
  .refine((s) => Date.parse(s) <= Date.now() + 86_400_000, "can't be in the future");
const optText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

const contact = z.object({
  name: optText(120),
  email: z.string().trim().email().max(200).optional(),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, "doesn't look like a phone number").optional(),
  source_url: url,
}).refine((c) => c.email || c.phone, "a contact needs an email or a phone");

export const SIGNALS = ["distress-sale", "urgent-sale", "below-market", "relocation", "auction", "receivership", "court", "dispute",
  "needs-renovation", "needs-major-repairs", "uncompleted", "estate-sale", "bank-disposal"] as const;

export const propertyFind = z.object({
  source_url: url,
  found_at: when,
  title: z.string().trim().min(5).max(160),
  description: optText(3000),
  city: z.string().trim().toLowerCase().min(2).max(40),
  area: z.string().trim().toLowerCase().max(80).optional(),
  address: optText(300),
  kind: z.enum(["detached-duplex", "semi-detached-duplex", "terrace", "apartment", "penthouse", "bungalow", "land"]).optional(),
  purpose: z.enum(["buy", "rent"]).default("buy"),
  bedrooms: z.number().int().min(0).max(30).optional(),
  title_type: optText(80),
  price_ngn: z.number().int().positive().optional(),
  est_market_ngn: z.number().int().positive().optional(),
  signals: z.array(z.enum(SIGNALS)).default([]),
  contact: contact.optional(),
});

export const supplierFind = z.object({
  found_at: when,
  maker: z.string().trim().min(2).max(160),
  country: optText(60),
  website: url.optional(),
  category: z.string().trim().min(2).max(60),
  products: optText(500),
  distributor_status: z.enum(["NO_DISTRIBUTOR", "WEAK", "HAS_DISTRIBUTOR", "UNKNOWN"]).default("UNKNOWN"),
  evidence_urls: z.array(url).max(10).default([]),
  certification_note: optText(300),
  fob_price_usd: z.number().positive().optional(),
  freight_usd: z.number().min(0).optional(),
  contact: z.object({ name: optText(120), email: z.string().trim().email().max(200), source_url: url }).optional(),
});

export const RESEARCH_SCHEMA = z.object({
  source: z.enum(["research", "manual", "maker-distributors", "diaspora-demand"]).default("research"),
  note: optText(300),
  is_sample: z.boolean().default(false),
  properties: z.array(propertyFind).max(200).default([]),
  suppliers: z.array(supplierFind).max(200).default([]),
}).refine((b) => b.properties.length + b.suppliers.length > 0, "nothing to load");

export type ResearchBatch = z.infer<typeof RESEARCH_SCHEMA>;

export const RESEARCH_EXAMPLE = JSON.stringify({
  source: "research",
  note: "Abuja distress sales from public notices, week of 7 Dec 2026",
  properties: [{
    source_url: "https://example.ng/notices/123",
    found_at: "2026-12-10T09:30:00Z",
    title: "4-bedroom terrace, Gwarinpa: urgent sale",
    city: "abuja", area: "gwarinpa", kind: "terrace", purpose: "buy", bedrooms: 4,
    title_type: "Certificate of Occupancy (C of O)", price_ngn: 95000000, est_market_ngn: 130000000,
    signals: ["urgent-sale", "relocation"],
    contact: { name: "Agent name as published", phone: "0803 000 0000", source_url: "https://example.ng/notices/123" },
  }],
  suppliers: [],
}, null, 2);
