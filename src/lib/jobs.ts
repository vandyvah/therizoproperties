import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Job routes are called by pg_cron with a shared secret header. */
export function jobAuthorised(request: Request): boolean {
  const expected = process.env.JOBS_SECRET ?? "";
  const got = request.headers.get("x-jobs-secret") ?? "";
  if (expected.length < 24 || got.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}
