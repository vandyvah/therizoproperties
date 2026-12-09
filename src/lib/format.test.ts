import { describe, expect, it } from "vitest";
import { formatNgn, formatNgnCompact } from "./format";
import { SAMPLE_RATES, convertFromNgn, formatConverted, isDisplayCurrency } from "./currency";

describe("naira formatting", () => {
  it("formats full and compact amounts", () => {
    expect(formatNgn(1_650_000_000)).toBe("₦1,650,000,000");
    expect(formatNgnCompact(1_650_000_000)).toBe("₦1.65bn");
    expect(formatNgnCompact(215_000_000)).toBe("₦215m");
    expect(formatNgnCompact(7_500_000)).toBe("₦7.5m");
    expect(formatNgnCompact(75_000)).toBe("₦75k");
  });
});

describe("currency display", () => {
  it("converts using naira-per-unit rates", () => {
    expect(convertFromNgn(2_050_000, "GBP", SAMPLE_RATES)).toBeCloseTo(1000);
    expect(convertFromNgn(100, "NGN", SAMPLE_RATES)).toBe(100);
  });
  it("always marks foreign figures as approximate", () => {
    expect(formatConverted(1_550_000, "USD", SAMPLE_RATES)).toBe("≈ US$1,000");
    expect(formatConverted(1_550_000_000, "USD", SAMPLE_RATES, true)).toBe("≈ US$1m");
  });
  it("rejects missing or invalid rates", () => {
    expect(() => convertFromNgn(1, "CAD", { ...SAMPLE_RATES, ngnPer: { ...SAMPLE_RATES.ngnPer, CAD: 0 } })).toThrow();
  });
  it("validates currency codes", () => {
    expect(isDisplayCurrency("GBP")).toBe(true);
    expect(isDisplayCurrency("EUR")).toBe(false);
  });
});
