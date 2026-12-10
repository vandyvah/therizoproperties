import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  complianceProblems, contactHash, decodeContact, inQuietHours, lagosHour, maskContact, normaliseContact,
  unsubscribeUrl, verifyUnsubscribe, withOptOut,
} from "./outreach";

describe("contacts", () => {
  it("normalise the same way as contact_hash() in SQL", () => {
    expect(normaliseContact(" 0803 483 0087 ")).toBe("2348034830087");
    expect(normaliseContact("+234 (803) 483-0087")).toBe("2348034830087");
    expect(normaliseContact(" Ada@Example.NG ")).toBe("ada@example.ng");
    expect(contactHash("Ada@Example.NG")).toBe(createHash("sha256").update("ada@example.ng").digest("hex"));
  });
  it("mask for the public unsubscribe page", () => {
    expect(maskContact("ada@example.ng")).toBe("a***@example.ng");
    expect(maskContact("08034830087")).toBe("+234 *** *** 0087");
  });
});

describe("message rules", () => {
  it("flag a message that doesn't name Therizo or lacks the opt-out", () => {
    expect(complianceProblems("email", "Hello, we buy houses quickly for cash, call us.")).toEqual(
      expect.arrayContaining(["Say it is from Therizo.", "Include the unsubscribe line."]));
    expect(complianceProblems("sms", "Hello from Therizo about your house in Gwarinpa.")).toContain('Include "Reply STOP to opt out."');
    expect(complianceProblems("sms", "Hello from Therizo about your house in Gwarinpa. Reply STOP to opt out.")).toEqual([]);
  });
  it("add the opt-out line once", () => {
    const email = withOptOut("email", "Hello from Therizo about your home.", "https://t.ng/unsubscribe?c=x&s=y");
    expect(email).toMatch(/unsubscribe here: https:\/\/t\.ng\/unsubscribe/);
    expect(complianceProblems("email", email)).toEqual([]);
    expect(withOptOut("email", email, "https://other")).toBe(email);
    const sms = withOptOut("sms", "Hello from Therizo.", "");
    expect(sms).toBe("Hello from Therizo. Reply STOP to opt out.");
    expect(withOptOut("sms", sms, "")).toBe(sms);
  });
});

describe("quiet hours (Lagos)", () => {
  it("wrap past midnight and allow 'none'", () => {
    expect(inQuietHours(21, 20, 8)).toBe(true);
    expect(inQuietHours(7, 20, 8)).toBe(true);
    expect(inQuietHours(8, 20, 8)).toBe(false);
    expect(inQuietHours(13, 12, 14)).toBe(true);
    expect(inQuietHours(3, 0, 0)).toBe(false);
  });
  it("reads the hour in Lagos (UTC+1)", () => {
    expect(lagosHour(new Date("2026-12-10T22:30:00Z"))).toBe(23);
    expect(lagosHour(new Date("2026-12-10T23:30:00Z"))).toBe(0);
  });
});

describe("unsubscribe links", () => {
  const secret = "s".repeat(32);
  it("only unsubscribe the contact they were made for", () => {
    const url = new URL(unsubscribeUrl("https://therizoproperties.com/", "Ada@Example.ng", secret));
    const c = decodeContact(url.searchParams.get("c")!);
    expect(c).toBe("ada@example.ng");
    expect(verifyUnsubscribe(c, url.searchParams.get("s")!, secret)).toBe(true);
    expect(verifyUnsubscribe("bob@example.ng", url.searchParams.get("s")!, secret)).toBe(false);
    expect(verifyUnsubscribe(c, url.searchParams.get("s")!, "x".repeat(32))).toBe(false);
    expect(verifyUnsubscribe(c, "", secret)).toBe(false);
  });
});
