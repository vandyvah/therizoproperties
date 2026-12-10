import { z } from "zod";

/**
 * Public form schemas, shared by server actions and tests. Phase 1 validates
 * and acknowledges; Phase 2 stores submissions (with consent timestamps),
 * adds Turnstile bot checks and rate limits, and sends notifications.
 */
export type FormState = { ok: boolean; message?: string; errors?: Record<string, string> };

export const PHASE1_NOTICE = "Preview build: this form validates but is not connected yet, so nothing was sent or stored.";

const name = z.string().trim().min(2, "Please enter your name").max(120);
const email = z.string().trim().email("Enter a valid email address").max(200);
const phone = z
  .string()
  .trim()
  .max(30)
  .regex(/^[+()\d\s-]{7,}$/, "Enter a valid phone number, including country code if outside Nigeria");
const optionalPhone = z.union([z.literal(""), phone]).optional();
const consent = z.literal("on", { message: "Please confirm you agree to be contacted" });

export const enquirySchema = z.object({
  listingId: z.string().regex(/^[a-z0-9]{6}$/),
  name,
  email,
  phone: optionalPhone,
  message: z.string().trim().min(10, "Tell the lister a little more (10 characters or more)").max(2000),
  consent,
});

export const inspectionSchema = z.object({
  listingId: z.string().regex(/^[a-z0-9]{6}$/),
  name,
  email,
  phone,
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
  timeOfDay: z.enum(["morning", "afternoon", "either"]),
  mode: z.enum(["in-person", "video"]),
  consent,
});

export const reportSchema = z.object({
  listingId: z.string().regex(/^[a-z0-9]{6}$/),
  reason: z.enum(["fake-or-sold", "wrong-details", "suspicious-lister", "asked-for-payment", "other"]),
  details: z.string().trim().min(10, "Please give a few details").max(2000),
  email: z.union([z.literal(""), email]).optional(),
});

export const contactSchema = z.object({
  name,
  email,
  phone: optionalPhone,
  topic: z.enum(["buying", "listing", "selling-to-therizo", "verification", "press", "other"]),
  message: z.string().trim().min(10, "Please write a little more").max(4000),
  consent,
});

export const MATERIAL_CATEGORIES = ["Sand", "Gravel", "Cement", "Iron rods / rebar", "Blocks", "Granite", "Plumbing", "Electrical", "Roofing", "Finishing", "Other"] as const;

export const materialsSchema = z.object({
  name,
  email,
  phone,
  role: z.enum(["developer", "contractor", "owner", "other"], { message: "Choose your role" }),
  siteLocation: z.string().trim().min(5, "Where is the site?").max(200),
  timeline: z.enum(["this-week", "2-weeks", "this-month", "planning"], { message: "Choose a timeline" }),
  categories: z.array(z.enum(MATERIAL_CATEGORIES)).min(1, "Choose at least one material"),
  items: z.string().trim().min(10, "List the materials, specification and quantity").max(4000),
  consent,
});

export const sellSchema = z.object({
  name,
  email,
  phone,
  city: z.enum(["abuja", "lagos", "port-harcourt", "other"]),
  address: z.string().trim().min(5, "Enter the property's area or address").max(300),
  type: z.string().trim().min(2).max(60),
  condition: z.enum(["good", "needs-cosmetic-work", "needs-major-repairs", "uncompleted-building", "land"]),
  reason: z.enum(["urgent-sale", "relocation", "debt", "inheritance", "repairs-needed", "other"]),
  askingPrice: z.preprocess((v) => (v === "" ? undefined : Number(String(v).replace(/[^\d]/g, ""))), z.number().int().positive().optional()),
  timeline: z.enum(["within-2-weeks", "within-1-month", "within-3-months", "flexible"]),
  documents: z.array(z.enum(["c-of-o", "governors-consent", "r-of-o", "deed-of-assignment", "survey-plan", "building-approval", "none"])).default([]),
  notes: z.string().trim().max(3000).optional(),
  consent,
});

/** The exact consent wording on the Sell to Therizo form; stored with every submission. */
export const SELL_CONSENT =
  "I'm the owner or authorised to act for the owner. I agree that Therizo may store these details and photos to review the property and contact me about it, as described in the privacy policy.";

/** Seller photos: optional, resized in the browser before upload. */
export const SELL_PHOTOS = { max: 8, maxBytes: 10 * 1024 * 1024 } as const;

/** Checks an uploaded photo by its first bytes, not by the name or type the browser claims. */
export function photoKind(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

export const reportFraudSchema = z.object({
  what: z.string().trim().min(20, "Please describe what happened (20 characters or more)").max(5000),
  where: z.string().trim().max(500).optional(),
  email: z.union([z.literal(""), email]).optional(),
});

/** Turn FormData into a plain object (multi-value fields become arrays). */
export function formDataToObject(fd: FormData, multi: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(fd.keys())) {
    out[key] = multi.includes(key) ? fd.getAll(key).map(String) : String(fd.get(key) ?? "");
  }
  for (const k of multi) if (!(k in out)) out[k] = [];
  return out;
}

export function zodErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Honeypot: real people never fill the hidden "website" field. */
export function isBot(fd: FormData): boolean {
  return String(fd.get("website") ?? "").trim() !== "";
}
