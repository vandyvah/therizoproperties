import { z } from "zod";
import { PROPERTY_TYPES } from "./constants";
import type { TitleType } from "./types";

/** Shared by the lister's form (client) and the server actions. */
export const TITLE_TYPES: TitleType[] = [
  "Certificate of Occupancy (C of O)",
  "Governor's Consent",
  "Minister's Consent (FCT)",
  "Right of Occupancy (R of O)",
  "Deed of Assignment (on a C of O)",
];

export const FEATURE_OPTIONS = [
  "Boys' quarters", "Swimming pool", "Gym", "Borehole", "Fitted kitchen", "Air conditioning", "24-hour power",
  "Solar / inverter", "CCTV", "Gated estate", "Security post", "Elevator", "Study", "Cinema room",
  "Garden", "Serviced", "Interlocked compound", "Fenced and gated plot",
] as const;

export const DOC_TYPES = {
  title: "Title document (C of O, Consent, R of O or Deed)",
  survey_plan: "Survey plan",
  id: "Your government ID",
  mandate: "Written mandate from the owner (agents)",
  building_approval: "Building approval",
  receipt: "Ground rent / land use charge receipt",
  other: "Other",
} as const;

const intFrom = (min: number, max: number) =>
  z.preprocess((v) => {
    const s = String(v ?? "").replace(/[^\d]/g, "");
    return s === "" ? undefined : Number(s);
  }, z.number().int().min(min).max(max).optional());

export const listingSchema = z
  .object({
    title: z.string().trim().min(10, "Use at least 10 characters, e.g. \"4-bed detached duplex with BQ\"").max(120),
    purpose: z.enum(["buy", "rent"], { message: "Choose sale or rent" }),
    kind: z.enum(PROPERTY_TYPES as [string, ...string[]], { message: "Choose the property type" }),
    price_ngn: z.preprocess(
      (v) => Number(String(v ?? "").replace(/[^\d]/g, "") || 0),
      z.number().int().min(100_000, "Enter the full price in naira").max(1_000_000_000_000),
    ),
    bedrooms: intFrom(0, 30),
    bathrooms: intFrom(0, 30),
    size_sqm: intFrom(1, 1_000_000),
    plot_sqm: intFrom(1, 10_000_000),
    parking: intFrom(0, 50),
    furnishing: z.enum(["furnished", "semi-furnished", "unfurnished"]).optional().or(z.literal("").transform(() => undefined)),
    completion: z.enum(["completed", "off-plan"]).optional().or(z.literal("").transform(() => undefined)),
    title_type: z.enum(TITLE_TYPES as [string, ...string[]], { message: "Choose the title document" }),
    features: z.array(z.string()).default([]).transform((xs) => xs.filter((x) => (FEATURE_OPTIONS as readonly string[]).includes(x))),
    description: z.string().trim().min(80, "Describe the property in at least 80 characters").max(4000),
    city_slug: z.enum(["abuja", "lagos", "port-harcourt"]),
    area_slug: z.string().min(1, "Choose the area"),
    address_line: z.string().trim().min(5, "Enter the street address (only Therizo staff see it)").max(200),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "land" && !v.plot_sqm) ctx.addIssue({ code: "custom", path: ["plot_sqm"], message: "Enter the plot size for land" });
    if (v.kind !== "land" && v.bedrooms === undefined) ctx.addIssue({ code: "custom", path: ["bedrooms"], message: "Enter the number of bedrooms" });
  });

export type ListingInput = z.infer<typeof listingSchema>;

export const signUpSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  phone: z.string().trim().refine((p) => /^(\+?234|0)?[789][01]\d{8}$/.test(p.replace(/[\s-]/g, "")), "Enter a Nigerian mobile number, e.g. 0803 123 4567"),
  password: z.string().min(10, "Use at least 10 characters").max(72),
  account_type: z.enum(["agent", "developer", "owner"], { message: "Choose who you are" }),
  company: z.string().trim().max(120).optional(),
  terms: z.literal("on", { message: "Please accept the terms to continue" }),
});

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
