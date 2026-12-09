import { createHash, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_MAX_PER_HOUR = 5;

export const newOtp = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** Codes are stored hashed with the user id and a server-side pepper. */
export function hashOtp(code: string, userId: string, pepper = process.env.OTP_PEPPER ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "dev-pepper") {
  return createHash("sha256").update(`${pepper}:${userId}:${code}`).digest("hex");
}

export function otpMatches(code: string, userId: string, storedHash: string) {
  const a = Buffer.from(hashOtp(code.replace(/\D/g, ""), userId), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
