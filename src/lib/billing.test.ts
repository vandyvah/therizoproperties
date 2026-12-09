import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { handlePaymentWebhook, validateCart, type PlanRow } from "./billing";
import { paystack, paystackEventId, paystackSignatureValid } from "./payments/paystack";
import type { PaymentProvider } from "./payments/provider";

const SECRET = "sk_test_example";
const sign = (body: string) => createHmac("sha512", SECRET).update(body).digest("hex");

const plans: PlanRow[] = [
  { id: "1", code: "verification", kind: "verification", name: "Verification", summary: "", price_ngn: 75000, duration_days: null, active: true },
  { id: "2", code: "list-30", kind: "listing", name: "30 days", summary: "", price_ngn: 25000, duration_days: 30, active: true },
  { id: "3", code: "list-60", kind: "listing", name: "60 days", summary: "", price_ngn: 45000, duration_days: 60, active: true },
  { id: "4", code: "old", kind: "listing", name: "Old", summary: "", price_ngn: 1, duration_days: 30, active: false },
];

describe("validateCart", () => {
  it("totals from the plans table, not from the browser", () => {
    const r = validateCart(["verification", "list-60", "verification"], plans);
    expect(r).toMatchObject({ ok: true, total: 120000 });
  });
  it("refuses two listing periods, inactive plans and empty carts", () => {
    expect(validateCart(["list-30", "list-60"], plans).ok).toBe(false);
    expect(validateCart(["old"], plans).ok).toBe(false);
    expect(validateCart([], plans).ok).toBe(false);
  });
});

describe("Paystack signature", () => {
  it("accepts only the exact body signed with the secret", () => {
    const body = JSON.stringify({ event: "charge.success", data: { reference: "THZ-1" } });
    expect(paystackSignatureValid(body, sign(body), SECRET)).toBe(true);
    expect(paystackSignatureValid(body + " ", sign(body), SECRET)).toBe(false);
    expect(paystackSignatureValid(body, sign(body), "other")).toBe(false);
    expect(paystackSignatureValid(body, null, SECRET)).toBe(false);
    expect(paystackSignatureValid(body, "zz", SECRET)).toBe(false);
  });
  it("builds a stable event id for replays", () => {
    const b = { event: "charge.success", data: { id: 42, status: "success" } };
    expect(paystackEventId(b)).toBe(paystackEventId(JSON.parse(JSON.stringify(b))));
  });
});

/** A minimal stand-in for the Supabase client calls the webhook makes. */
function fakeDb(opts: { duplicate?: boolean; processed?: boolean; rpcResult?: string } = {}) {
  const calls: { rpc: unknown[]; updates: unknown[] } = { rpc: [], updates: [] };
  const chain = (result: unknown) => {
    const c: Record<string, unknown> = {};
    for (const m of ["eq", "select", "single"]) c[m] = () => c;
    c.then = (res: (v: unknown) => void) => res(result);
    return c;
  };
  const db = {
    from: () => ({
      upsert: () => ({ select: () => Promise.resolve({ data: opts.duplicate ? [] : [{ id: 1 }], error: null }) }),
      select: () => chain({ data: { processed_at: opts.processed ? "2026-01-01" : null } }),
      update: (row: unknown) => { calls.updates.push(row); return chain({ error: null }); },
    }),
    rpc: (name: string, args: unknown) => { calls.rpc.push({ name, args }); return Promise.resolve({ data: opts.rpcResult ?? "paid", error: null }); },
  };
  return { db: db as never, calls };
}

const provider = (amountKobo = 12_000_000): PaymentProvider => {
  const real = paystack(SECRET);
  return { ...real, verify: vi.fn(async (reference: string) => ({ reference, status: "success" as const, amountKobo, currency: "NGN", raw: {} })) };
};

describe("handlePaymentWebhook", () => {
  const body = JSON.stringify({ event: "charge.success", data: { id: 7, reference: "THZ-ABC", status: "success", amount: 1 } });

  it("rejects a bad signature before touching the database", async () => {
    const { db, calls } = fakeDb();
    const r = await handlePaymentWebhook(db, provider(), body, "bad");
    expect(r.status).toBe(401);
    expect(calls.rpc).toHaveLength(0);
  });

  it("re-verifies with Paystack and uses Paystack's amount, not the webhook's", async () => {
    const { db, calls } = fakeDb();
    const p = provider(12_000_000);
    const r = await handlePaymentWebhook(db, p, body, sign(body));
    expect(r).toEqual({ status: 200, body: "paid" });
    expect(p.verify).toHaveBeenCalledWith("THZ-ABC");
    expect(calls.rpc[0]).toMatchObject({ name: "fulfil_order", args: { _reference: "THZ-ABC", _amount_kobo: 12_000_000 } });
  });

  it("ignores a replay that was already processed", async () => {
    const { db, calls } = fakeDb({ duplicate: true, processed: true });
    const p = provider();
    const r = await handlePaymentWebhook(db, p, body, sign(body));
    expect(r.body).toBe("duplicate");
    expect(p.verify).not.toHaveBeenCalled();
    expect(calls.rpc).toHaveLength(0);
  });

  it("ignores events other than charge.success", async () => {
    const other = JSON.stringify({ event: "transfer.success", data: { id: 1 } });
    const { db, calls } = fakeDb();
    expect((await handlePaymentWebhook(db, provider(), other, sign(other))).body).toBe("ignored");
    expect(calls.rpc).toHaveLength(0);
  });
});
