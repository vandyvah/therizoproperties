import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "./harness";

const LISTER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const STAFF = "33333333-3333-4333-8333-333333333333";
const lister = { user: LISTER };
const other = { user: OTHER };
const staff = { user: STAFF };

let t: Awaited<ReturnType<typeof createDb>>;
let areaId: string;

const newListing = async (title = "Four bedroom duplex in Gwarinpa") => {
  const [row] = await t.as<{ id: string }>(lister,
    `insert into listings (lister_id, title, slug, purpose, kind, price_ngn, title_type, city_slug, area_id)
     values ($1, $2, 'four-bed-duplex', 'buy', 'detached-duplex', 250000000, 'Certificate of Occupancy (C of O)', 'abuja', $3) returning id`,
    [LISTER, title, areaId]);
  return row!.id;
};
const status = async (id: string) =>
  (await t.db.query<{ status: string }>(`select status from listings where id = $1`, [id])).rows[0]!.status;
const anonSees = async (id: string) => (await t.as("anon", `select id from listings where id = $1`, [id])).length === 1;

/** Creates an order the way the server action does (service role) and returns its reference. */
const order = async (listingId: string, codes: string[]) => {
  const ref = `THZ-T-${Math.random().toString(36).slice(2, 10)}`;
  const plans = (await t.db.query<{ id: string; code: string; kind: string; price_ngn: string; duration_days: number | null }>(
    `select id, code, kind, price_ngn, duration_days from plans where code = any($1)`, [codes])).rows;
  const total = plans.reduce((s, p) => s + Number(p.price_ngn), 0);
  const [o] = await t.as<{ id: string }>("service",
    `insert into orders (user_id, listing_id, reference, amount_ngn) values ($1, $2, $3, $4) returning id`, [LISTER, listingId, ref, total]);
  for (const p of plans) {
    await t.as("service", `insert into order_lines (order_id, plan_id, plan_code, plan_kind, duration_days, amount_ngn) values ($1,$2,$3,$4,$5,$6)`,
      [o!.id, p.id, p.code, p.kind, p.duration_days, p.price_ngn]);
  }
  return { ref, total };
};
const pay = (ref: string, kobo: number, st = "success") =>
  t.as<{ fulfil_order: string }>("service",
    `select fulfil_order($1, 'paystack', $2, $3, 'NGN', 'card', now(), '{}'::jsonb)`, [ref, st, kobo]);

const approve = async (listingId: string) => {
  const vid = (await t.as<{ start_verification: string }>(staff,
    `select start_verification($1, null)`, [listingId]))[0]!.start_verification;
  await t.as(staff, `update verification_checks set result = 'passed', public_detail = 'ok' where verification_id = $1`, [vid]);
  await t.as(staff, `select decide_verification($1, 'approved', null, 'Verification officer, A.A.')`, [vid]);
  return vid;
};

beforeAll(async () => {
  t = await createDb();
  await t.addUser(LISTER);
  await t.addUser(OTHER);
  await t.addUser(STAFF, { staff: true });
  const [a] = await t.as<{ id: string }>("service",
    `insert into areas (city_slug, slug, name) values ('abuja', 'gwarinpa', 'Gwarinpa') returning id`);
  areaId = a!.id;
});

describe("listing status rules", () => {
  it("lets a lister create a draft but never a live listing", async () => {
    await expect(t.as(lister,
      `insert into listings (lister_id, title, slug, purpose, kind, price_ngn, title_type, city_slug, area_id, status)
       values ($1, 'Four bedroom duplex in Gwarinpa', 'x', 'buy', 'land', 1, 'C of O', 'abuja', $2, 'live')`, [LISTER, areaId]))
      .rejects.toThrow(/cannot be created live/);
    const id = await newListing();
    expect(await status(id)).toBe("draft");
    expect(await anonSees(id)).toBe(false);
  });

  it("stops a lister from making their own listing live or approved", async () => {
    const id = await newListing();
    await expect(t.as(lister, `update listings set status = 'live' where id = $1`, [id])).rejects.toThrow(/go-live check/);
    await t.as(lister, `update listings set status = 'submitted' where id = $1`, [id]);
    await expect(t.as(lister, `update listings set status = 'approved' where id = $1`, [id])).rejects.toThrow(/not allowed/);
    await expect(t.as(lister, `update listings set expires_at = now() + interval '1 year' where id = $1`, [id])).rejects.toThrow(/System fields/);
  });

  it("hides other listers' drafts", async () => {
    const id = await newListing();
    expect(await t.as(other, `select id from listings where id = $1`, [id])).toHaveLength(0);
    const upd = await t.as(other, `update listings set title = 'Hijacked title here' where id = $1 returning id`, [id]);
    expect(upd).toHaveLength(0);
  });
});

describe("verification", () => {
  it("needs the fee paid, or a written reason to waive it", async () => {
    const id = await newListing();
    await expect(t.as(staff, `select start_verification($1, null)`, [id])).rejects.toThrow(/fee has not been paid/);
    await expect(t.as(lister, `select start_verification($1, 'friend')`, [id])).rejects.toThrow(/Staff only/);
    const r = await t.as(staff, `select start_verification($1, 'Launch partner, approved by CEO')`, [id]);
    expect(r).toHaveLength(1);
    expect(await status(id)).toBe("in_verification");
  });

  it("refuses approval while any check is pending", async () => {
    const id = await newListing();
    const vid = (await t.as<{ start_verification: string }>(staff, `select start_verification($1, 'test')`, [id]))[0]!.start_verification;
    await expect(t.as(staff, `select decide_verification($1, 'approved', null, 'Officer')`, [vid])).rejects.toThrow(/Every check/);
  });

  it("keeps the verification log append-only", async () => {
    await expect(t.as("service", `delete from verification_events`)).rejects.toThrow(/append-only/);
    await expect(t.as("service", `update verification_events set kind = 'x'`)).rejects.toThrow(/append-only/);
  });

  it("does not put a verified but unpaid listing live", async () => {
    const id = await newListing();
    await t.as(staff, `select start_verification($1, 'test')`, [id]).then(async ([r]) => {
      const vid = (r as { start_verification: string }).start_verification;
      await t.as(staff, `update verification_checks set result = 'passed' where verification_id = $1`, [vid]);
      await t.as(staff, `select decide_verification($1, 'approved', null, 'Officer')`, [vid]);
    });
    expect(await status(id)).toBe("approved");
    expect(await anonSees(id)).toBe(false);
  });
});

describe("payments", () => {
  it("never lets a signed-in user write payments, orders or entitlements", async () => {
    const id = await newListing();
    await expect(t.as(lister, `insert into entitlements (listing_id, kind, source, duration_days) values ($1, 'listing', 'payment', 30)`, [id])).rejects.toThrow();
    await expect(t.as(lister, `insert into orders (user_id, reference, amount_ngn) values ($1, 'x', 1)`, [LISTER])).rejects.toThrow();
    await expect(t.as(lister, `select fulfil_order('x', 'paystack', 'success', 100, 'NGN', null, now(), '{}')`)).rejects.toThrow(/permission denied/);
  });

  it("rejects a payment for the wrong amount", async () => {
    const id = await newListing();
    const { ref, total } = await order(id, ["verification"]);
    await expect(pay(ref, total * 100 - 100)).rejects.toThrow(/mismatch/);
  });

  it("goes live only when paid AND verified, and starts the period at verification", async () => {
    const id = await newListing();
    await t.as(lister, `update listings set status = 'submitted' where id = $1`, [id]);
    const { ref, total } = await order(id, ["verification", "list-60"]);
    expect((await pay(ref, total * 100))[0]!.fulfil_order).toBe("paid");
    // paid, not yet verified: the 60 days have not started
    const pending = await t.db.query<{ starts_at: string | null }>(`select starts_at from entitlements where listing_id = $1 and kind = 'listing'`, [id]);
    expect(pending.rows[0]!.starts_at).toBeNull();
    expect(await anonSees(id)).toBe(false);

    await approve(id);
    expect(await status(id)).toBe("live");
    expect(await anonSees(id)).toBe(true);
    const view = await t.as("anon", `select check_key from listing_verification_public where listing_id = $1`, [id]);
    expect(view).toHaveLength(6);
  });

  it("is idempotent: a replayed payment changes nothing", async () => {
    const id = await newListing();
    const { ref, total } = await order(id, ["verification"]);
    expect((await pay(ref, total * 100))[0]!.fulfil_order).toBe("paid");
    expect((await pay(ref, total * 100))[0]!.fulfil_order).toBe("already_paid");
    const ents = await t.db.query(`select 1 from entitlements where listing_id = $1`, [id]);
    expect(ents.rows).toHaveLength(1);
    const pays = await t.db.query(`select 1 from payments where reference = $1`, [ref]);
    expect(pays.rows).toHaveLength(1);
  });

  it("stops a lister editing verified facts on a live listing", async () => {
    const id = await newListing();
    const { ref, total } = await order(id, ["verification", "list-30"]);
    await pay(ref, total * 100);
    await approve(id);
    await expect(t.as(lister, `update listings set price_ngn = 1000 where id = $1`, [id])).rejects.toThrow(/Verified details/);
    await t.as(lister, `update listings set description = 'Freshly painted.' where id = $1`, [id]);
  });
});

describe("expiry and re-verification", () => {
  it("hides a listing the moment its paid period ends, and the job marks it expired", async () => {
    const id = await newListing();
    const { ref, total } = await order(id, ["verification", "list-30"]);
    await pay(ref, total * 100);
    await approve(id);
    expect(await anonSees(id)).toBe(true);
    await t.db.query(`update entitlements set starts_at = now() - interval '31 days', ends_at = now() - interval '1 day' where listing_id = $1 and kind = 'listing'`, [id]);
    expect(await anonSees(id)).toBe(false); // the policy hides it at once
    await t.as("service", `select expire_listings()`);
    expect(await status(id)).toBe("expired");
  });

  it("hides a listing whose re-verification is overdue", async () => {
    const id = await newListing();
    const { ref, total } = await order(id, ["verification", "list-90"]);
    await pay(ref, total * 100);
    await approve(id);
    await t.db.query(`update verifications set reverify_due = current_date - 1 where listing_id = $1`, [id]);
    expect(await anonSees(id)).toBe(false);
  });

  it("lets staff sponsor a verified listing without payment, and records who did it", async () => {
    const id = await newListing();
    await t.as(staff, `select start_verification($1, 'Sponsored launch listing')`, [id]);
    const vid = (await t.db.query<{ id: string }>(`select id from verifications where listing_id = $1`, [id])).rows[0]!.id;
    await t.as(staff, `update verification_checks set result = 'passed' where verification_id = $1`, [vid]);
    await t.as(staff, `select decide_verification($1, 'approved', null, 'Officer')`, [vid]);
    await t.as(staff, `select grant_sponsored($1, 30, 'Launch partner')`, [id]);
    expect(await anonSees(id)).toBe(true);
    const audit = await t.db.query(`select 1 from audit_log where entity = 'verifications' and actor_user_id = $1`, [STAFF]);
    expect(audit.rows.length).toBeGreaterThan(0);
  });
});

describe("profiles", () => {
  it("never lets users mark their own phone as verified", async () => {
    await expect(t.as(lister, `update profiles set phone_verified_at = now() where user_id = $1`, [LISTER])).rejects.toThrow(/server only/);
  });
});

describe("public listings view (Phase 5)", () => {
  const goLive = async (title: string) => {
    const id = await newListing(title);
    const { ref, total } = await order(id, ["verification", "list-60"]);
    await pay(ref, total * 100);
    await approve(id);
    return id;
  };

  it("shows only public listings, without the address or the lister's account", async () => {
    const live = await goLive("Four bedroom duplex for the public view");
    const draft = await newListing("A draft that must stay hidden");
    await t.db.query(`update listings set address_line = 'Plot 1, Secret Close' where id = $1`, [live]);
    const rows = await t.as<Record<string, unknown>>("anon", `select * from public_listings where id = any($1)`, [[live, draft]]);
    expect(rows.map((r) => r.id)).toEqual([live]);
    const row = rows[0]!;
    expect(row).not.toHaveProperty("address_line");
    expect(row).not.toHaveProperty("lister_id");
    expect(row.area_slug).toBe("gwarinpa");
    expect(JSON.stringify(row)).not.toContain("Secret Close");
    expect(JSON.stringify(row)).not.toContain("@test.ng");
  });

  it("names agents by company but never names a private owner", async () => {
    const id = await goLive("Three bedroom terrace for the owner test");
    const owner = await t.as<{ lister_name: string; lister_type: string }>("anon", `select lister_name, lister_type from public_listings where id = $1`, [id]);
    expect(owner[0]).toEqual({ lister_name: "Private owner", lister_type: "owner" });
    await t.db.query(`update profiles set account_type = 'agent', company = 'Sample Realty Ltd', agent_reg_body = 'ESVARBON', agent_reg_number = 'A/123' where user_id = $1`, [LISTER]);
    const agent = await t.as<{ lister_name: string; lister_registration: string; lister_listings_count: number }>("anon",
      `select lister_name, lister_registration, lister_listings_count from public_listings where id = $1`, [id]);
    expect(agent[0]!.lister_name).toBe("Sample Realty Ltd");
    expect(agent[0]!.lister_registration).toBe("ESVARBON A/123");
    expect(agent[0]!.lister_listings_count).toBeGreaterThanOrEqual(2);
    await t.db.query(`update profiles set account_type = null, company = null where user_id = $1`, [LISTER]);
  });
});

describe("price report editions (Phase 5)", () => {
  it("are public, written by the server only, and frozen once published", async () => {
    await t.as("service", `insert into price_reports (city_slug, edition, listing_count, data, method_version) values ('abuja', '2026-11-01', 3, '{"areas": []}', 'v1')`);
    expect(await t.as("anon", `select edition from price_reports where city_slug = 'abuja'`)).toHaveLength(1);
    await expect(t.as(staff, `insert into price_reports (city_slug, edition, listing_count, data, method_version) values ('abuja', '2026-10-01', 1, '{}', 'v1')`)).rejects.toThrow();
    await expect(t.as("service", `update price_reports set listing_count = 99 where city_slug = 'abuja'`)).rejects.toThrow();
    await expect(t.as("service", `insert into price_reports (city_slug, edition, listing_count, data, method_version) values ('abuja', '2026-10-15', 1, '{}', 'v1')`)).rejects.toThrow();
  });
});
