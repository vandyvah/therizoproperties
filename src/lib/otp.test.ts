import { describe, expect, it } from "vitest";
import { hashOtp, newOtp, otpMatches } from "./otp";
import { toTermiiNumber } from "./messaging-format";

describe("phone codes", () => {
  it("are six digits and only match for the same user", () => {
    const code = newOtp();
    expect(code).toMatch(/^\d{6}$/);
    const h = hashOtp(code, "user-a");
    expect(otpMatches(code, "user-a", h)).toBe(true);
    expect(otpMatches(code, "user-b", h)).toBe(false);
    expect(otpMatches("000000" === code ? "111111" : "000000", "user-a", h)).toBe(false);
  });
});

describe("toTermiiNumber", () => {
  it("normalises Nigerian numbers", () => {
    expect(toTermiiNumber("0803 483 0087")).toBe("2348034830087");
    expect(toTermiiNumber("+234 803 483 0087")).toBe("2348034830087");
    expect(toTermiiNumber("8034830087")).toBe("2348034830087");
    expect(toTermiiNumber("+44 7700 900123")).toBeNull();
  });
});
