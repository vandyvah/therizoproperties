import { describe, expect, it } from "vitest";
import { leadSummaryPrompt, outreachDraftPrompt, parseReplyClass, replyClassificationPrompt, splitEmailDraft } from "./llm-prompts";

const lead = { title: "4-bed terrace, Gwarinpa", area: "Gwarinpa", city: "Abuja", kind: "terrace", bedrooms: 4, purpose: "buy" as const,
  price_ngn: 95_000_000, source_url: "https://example.ng/notice/1", found_at: "2026-12-10T09:00:00Z", contact_first_name: "Ada" };

describe("AI writer prompts", () => {
  it("give the model facts only, never contact details", () => {
    const p = outreachDraftPrompt(lead, "email");
    expect(p.input).toContain("₦95,000,000");
    expect(p.input).toContain("https://example.ng/notice/1");
    expect(p.input).not.toMatch(/@|\+234|080/);
    expect(p.instructions).toMatch(/ONLY the facts/);
    expect(p.instructions).toMatch(/Do NOT add an unsubscribe/);
  });
  it("keep SMS short", () => {
    expect(outreachDraftPrompt(lead, "sms").instructions).toMatch(/280 characters/);
    expect(leadSummaryPrompt(lead).maxOutputTokens).toBeLessThanOrEqual(200);
  });
  it("read reply classes defensively", () => {
    expect(replyClassificationPrompt("stop").instructions).toMatch(/When unsure between opt_out/);
    expect(parseReplyClass(" Opt_Out. ")).toBe("opt_out");
    expect(parseReplyClass("Interested")).toBe("interested");
    expect(parseReplyClass("maybe later")).toBe("other");
  });
  it("split an email draft into subject and body", () => {
    expect(splitEmailDraft("Subject: Your home in Gwarinpa\n\nHello Ada,\nThis is Therizo.")).toEqual({ subject: "Your home in Gwarinpa", body: "Hello Ada,\nThis is Therizo." });
    expect(splitEmailDraft("Hello Ada")).toEqual({ subject: null, body: "Hello Ada" });
  });
});
