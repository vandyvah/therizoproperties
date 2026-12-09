import { describe, expect, it } from "vitest";
import { enquirySchema, formDataToObject, isBot, materialsSchema, sellSchema } from "./forms";

describe("public form validation", () => {
  const ok = { listingId: "k7m2qp", name: "Ada Obi", email: "ada@example.com", phone: "+44 7700 900123", message: "Is this still available?", consent: "on" };
  it("accepts a valid enquiry", () => {
    expect(enquirySchema.safeParse(ok).success).toBe(true);
  });
  it("requires consent", () => {
    expect(enquirySchema.safeParse({ ...ok, consent: undefined }).success).toBe(false);
  });
  it("rejects a bad listing id and email", () => {
    expect(enquirySchema.safeParse({ ...ok, listingId: "../x" }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...ok, email: "nope" }).success).toBe(false);
  });
  it("parses multi-value documents and asking price", () => {
    const fd = new FormData();
    for (const [k, v] of Object.entries({ name: "Ada Obi", email: "ada@example.com", phone: "08031234567", city: "abuja", address: "3rd Avenue, Gwarinpa", type: "terrace", condition: "good", reason: "relocation", askingPrice: "₦120,000,000", timeline: "flexible", consent: "on" })) fd.set(k, v);
    fd.append("documents", "c-of-o");
    fd.append("documents", "survey-plan");
    const r = sellSchema.safeParse(formDataToObject(fd, ["documents"]));
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.documents).toEqual(["c-of-o", "survey-plan"]);
      expect(r.data.askingPrice).toBe(120_000_000);
    }
  });
  it("validates a materials request with several categories", () => {
    const fd = new FormData();
    for (const [k, v] of Object.entries({ name: "Ada Obi", email: "ada@example.com", phone: "08031234567", role: "contractor", siteLocation: "Lokogoma, Abuja", timeline: "2-weeks", items: "Cement 42.5R, 600 bags", consent: "on" })) fd.set(k, v);
    fd.append("categories", "Cement");
    fd.append("categories", "Blocks");
    expect(materialsSchema.safeParse(formDataToObject(fd, ["categories"])).success).toBe(true);
    fd.delete("categories");
    fd.append("categories", "Plutonium");
    expect(materialsSchema.safeParse(formDataToObject(fd, ["categories"])).success).toBe(false);
  });
  it("flags the honeypot", () => {
    const fd = new FormData();
    fd.set("website", "http://spam.example");
    expect(isBot(fd)).toBe(true);
    expect(isBot(new FormData())).toBe(false);
  });
});
