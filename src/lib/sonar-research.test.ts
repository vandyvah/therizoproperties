import { describe, expect, it } from "vitest";
import { RESEARCH_EXAMPLE, RESEARCH_SCHEMA } from "./sonar-research";

describe("research batch format", () => {
  it("accepts the documented example", () => {
    const r = RESEARCH_SCHEMA.safeParse(JSON.parse(RESEARCH_EXAMPLE));
    expect(r.success).toBe(true);
  });
  it("rejects a contact without the page it was published on", () => {
    const b = JSON.parse(RESEARCH_EXAMPLE);
    delete b.properties[0].contact.source_url;
    expect(RESEARCH_SCHEMA.safeParse(b).success).toBe(false);
  });
  it("rejects finds without a source link or with a future date, and empty batches", () => {
    const b = JSON.parse(RESEARCH_EXAMPLE);
    b.properties[0].source_url = "ftp://x";
    expect(RESEARCH_SCHEMA.safeParse(b).success).toBe(false);
    const c = JSON.parse(RESEARCH_EXAMPLE);
    c.properties[0].found_at = "2099-01-01";
    expect(RESEARCH_SCHEMA.safeParse(c).success).toBe(false);
    expect(RESEARCH_SCHEMA.safeParse({ properties: [] }).success).toBe(false);
  });
});
