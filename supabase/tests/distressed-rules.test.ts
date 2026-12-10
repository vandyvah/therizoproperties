import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "./harness";

const STAFF = "33333333-3333-4333-8333-333333333333";
const MEMBER = "44444444-4444-4444-8444-444444444444";
const staff = { user: STAFF };
const member = { user: MEMBER };

let t: Awaited<ReturnType<typeof createDb>>;
let areaId: string;

/** A submission arrives the way the server action writes it: service role. */
const submit = async () => {
  const [s] = await t.as<{ id: string }>("service",
    `insert into sell_submissions (name, email, phone, city, address, property_type, condition, reason, asking_price_ngn,
       timeline, consent_text, consent_at)
     values ('Ada Obi', 'ada@test.ng', '+2348030000000', 'abuja', '3rd Avenue, Gwarinpa', '4-bed terrace',
       'needs-major-repairs', 'relocation', 120000000, 'within-1-month', 'I agree', now()) returning id`);
  return s!.id;
};
const deal = async (patch = "") => {
  const [d] = await t.as<{ id: string }>(staff,
    `insert into acquisitions (title, created_by) values ('3-bed bungalow, Kubwa', $1) returning id`, [STAFF]);
  if (patch) await t.as(staff, `update acquisitions set ${patch} where id = $1`, [d!.id]);
  return d!.id;
};
const move = (id: string, stage: string) => t.as(staff, `update acquisitions set stage = $2 where id = $1`, [id, stage]);
const listingOf = async (id: string) =>
  (await t.db.query<{ listing_id: string | null }>(`select listing_id from acquisitions where id = $1`, [id])).rows[0]!.listing_id;
const listingStatus = async (id: string) =>
  (await t.db.query<{ status: string; source: string }>(`select status, source from listings where id = $1`, [id])).rows[0]!;
const anonSees = async (listingId: string) => (await t.as("anon", `select id from listings where id = $1`, [listingId])).length === 1;
const READY = `purchase_price_ngn = 80000000, listing_title = 'Renovated three bedroom bungalow in Gwarinpa',
  kind = 'bungalow', title_type = 'Certificate of Occupancy (C of O)', city_slug = 'abuja', list_price_ngn = 150000000, bedrooms = 3`;

beforeAll(async () => {
  t = await createDb();
  await t.addUser(STAFF, { staff: true });
  await t.addUser(MEMBER);
  const [a] = await t.as<{ id: string }>("service",
    `insert into areas (city_slug, slug, name) values ('abuja', 'gwarinpa', 'Gwarinpa') returning id`);
  areaId = a!.id;
});

describe("sell-to-therizo submissions", () => {
  it("are never readable or writable by the public or by ordinary members", async () => {
    const id = await submit();
    expect(await t.as("anon", `select id from sell_submissions where id = $1`, [id])).toHaveLength(0);
    expect(await t.as(member, `select id from sell_submissions where id = $1`, [id])).toHaveLength(0);
    await expect(t.as("anon", `insert into sell_submissions (name, email, phone, city, address, property_type, condition, reason,
      timeline, consent_text, consent_at) values ('x','x@x.ng','1','abuja','x','x','good','other','flexible','x', now())`)).rejects.toThrow();
    await expect(t.as(member, `insert into sell_submissions (name, email, phone, city, address, property_type, condition, reason,
      timeline, consent_text, consent_at) values ('x','x@x.ng','1','abuja','x','x','good','other','flexible','x', now())`)).rejects.toThrow();
    expect(await t.as(staff, `select id from sell_submissions where id = $1`, [id])).toHaveLength(1);
  });

  it("cannot be stored without a recorded consent", async () => {
    await expect(t.as("service", `insert into sell_submissions (name, email, phone, city, address, property_type, condition, reason,
      timeline, consent_text) values ('x','x@x.ng','1','abuja','x','x','good','other','flexible','x')`)).rejects.toThrow();
  });

  it("staff turn a submission into a deal once, carrying the seller's details", async () => {
    const id = await submit();
    await expect(t.as(member, `select convert_submission($1)`, [id])).rejects.toThrow(/Staff only/);
    const [{ convert_submission: aid }] = await t.as<{ convert_submission: string }>(staff, `select convert_submission($1)`, [id]) as [{ convert_submission: string }];
    const [{ convert_submission: again }] = await t.as<{ convert_submission: string }>(staff, `select convert_submission($1)`, [id]) as [{ convert_submission: string }];
    expect(again).toBe(aid);
    const d = (await t.db.query<{ source: string; owner_email: string; asking_price_ngn: string; city_slug: string }>(
      `select source, owner_email, asking_price_ngn, city_slug from acquisitions where id = $1`, [aid])).rows[0]!;
    expect(d).toMatchObject({ source: "sell_form", owner_email: "ada@test.ng", city_slug: "abuja" });
    expect(Number(d.asking_price_ngn)).toBe(120000000);
    const s = (await t.db.query<{ status: string }>(`select status from sell_submissions where id = $1`, [id])).rows[0]!;
    expect(s.status).toBe("converted");
  });
});

describe("acquisition pipeline", () => {
  it("is staff-only", async () => {
    const id = await deal();
    expect(await t.as("anon", `select id from acquisitions where id = $1`, [id])).toHaveLength(0);
    expect(await t.as(member, `select id from acquisitions where id = $1`, [id])).toHaveLength(0);
    await expect(t.as(member, `insert into acquisitions (title) values ('Not staff')`)).rejects.toThrow();
    expect(await t.as(member, `select * from acquisition_pipeline`)).toHaveLength(0);
  });

  it("logs every stage change in an append-only history", async () => {
    const id = await deal();
    await move(id, "reviewing");
    await move(id, "title_check");
    const rows = await t.as<{ kind: string; details: { from?: string; to?: string } }>(staff,
      `select kind, details from acquisition_activity where acquisition_id = $1 order by id`, [id]);
    expect(rows.map((r) => r.kind)).toEqual(["created", "stage", "stage"]);
    expect(rows[2]!.details).toMatchObject({ from: "reviewing", to: "title_check" });
    await t.as(staff, `delete from acquisition_activity where acquisition_id = $1`, [id]);           // no delete policy: 0 rows
    await expect(t.db.query(`delete from acquisition_activity where acquisition_id = $1`, [id])).rejects.toThrow(/append-only/);
    expect(await t.as(staff, `select id from acquisition_activity where acquisition_id = $1`, [id])).toHaveLength(3);
  });

  it("needs a purchase price before acquired, a reason to drop, and a sale price to sell", async () => {
    const id = await deal();
    await expect(move(id, "acquired")).rejects.toThrow(/purchase price/);
    await expect(move(id, "dropped")).rejects.toThrow(/why/);
    await t.as(staff, `update acquisitions set stage = 'dropped', dropped_reason = 'Title disputed' where id = $1`, [id]);
    await expect(t.as(staff, `insert into acquisitions (title, stage) values ('Straight to sold', 'sold')`)).rejects.toThrow();
  });

  it("refuses to list until the listing facts are complete", async () => {
    const id = await deal("purchase_price_ngn = 80000000");
    await expect(move(id, "listed")).rejects.toThrow(/Before listing, add: listing title, property type, title type, city, area, list price/);
    expect(await listingOf(id)).toBeNull();
  });

  it("Listed creates a Therizo Owned listing that is NOT live until it passes verification", async () => {
    const id = await deal(`${READY}, area_id = '${areaId}'`);
    await move(id, "listed");
    const lid = (await listingOf(id))!;
    expect(lid).toBeTruthy();
    expect(await listingStatus(lid)).toEqual({ status: "submitted", source: "therizo_owned" });
    expect(await anonSees(lid)).toBe(false);

    // The normal six-check verification, with no fee to waive.
    const [{ start_verification: vid }] = await t.as<{ start_verification: string }>(staff, `select start_verification($1, null)`, [lid]) as [{ start_verification: string }];
    expect(await anonSees(lid)).toBe(false);
    await t.as(staff, `update verification_checks set result = 'passed', public_detail = 'ok' where verification_id = $1`, [vid]);
    await t.as(staff, `select decide_verification($1, 'approved', null, 'Verification officer, A.A.')`, [vid]);
    expect((await listingStatus(lid)).status).toBe("live");
    expect(await anonSees(lid)).toBe(true);
  });

  it("a rejected verification keeps the Therizo Owned listing off the site", async () => {
    const id = await deal(`${READY}, area_id = '${areaId}'`);
    await move(id, "listed");
    const lid = (await listingOf(id))!;
    const [{ start_verification: vid }] = await t.as<{ start_verification: string }>(staff, `select start_verification($1, null)`, [lid]) as [{ start_verification: string }];
    await t.as(staff, `select decide_verification($1, 'rejected', 'Survey does not match', 'Verification officer, A.A.')`, [vid]);
    expect(await anonSees(lid)).toBe(false);
  });

  it("stepping back withdraws the listing; Sold takes it off the site for good", async () => {
    const id = await deal(`${READY}, area_id = '${areaId}'`);
    await move(id, "listed");
    const lid = (await listingOf(id))!;
    const [{ start_verification: vid }] = await t.as<{ start_verification: string }>(staff, `select start_verification($1, null)`, [lid]) as [{ start_verification: string }];
    await t.as(staff, `update verification_checks set result = 'passed' where verification_id = $1`, [vid]);
    await t.as(staff, `select decide_verification($1, 'approved', null, 'Verification officer, A.A.')`, [vid]);
    expect(await anonSees(lid)).toBe(true);

    await move(id, "renovating");
    expect((await listingStatus(lid)).status).toBe("withdrawn");
    expect(await anonSees(lid)).toBe(false);

    await move(id, "listed");                          // same listing, no duplicate
    expect(await listingOf(id)).toBe(lid);
    expect((await listingStatus(lid)).status).toBe("live");

    await expect(move(id, "sold")).rejects.toThrow(/sale price/);
    await t.as(staff, `update acquisitions set stage = 'sold', sale_price_ngn = 148000000 where id = $1`, [id]);
    expect((await listingStatus(lid)).status).toBe("sold");
    expect(await anonSees(lid)).toBe(false);
  });

  it("offer calculations are saved by staff and cannot be rewritten", async () => {
    const id = await deal();
    await t.as(staff, `insert into offer_calcs (acquisition_id, inputs, results, max_offer_ngn, created_by)
      values ($1, '{}', '{}', 50000000, $2)`, [id, STAFF]);
    await t.as(staff, `update offer_calcs set max_offer_ngn = 1 where acquisition_id = $1`, [id]);   // no update policy: 0 rows
    await expect(t.db.query(`update offer_calcs set max_offer_ngn = 1 where acquisition_id = $1`, [id])).rejects.toThrow(/append-only/);
    const kept = (await t.db.query<{ max_offer_ngn: string }>(`select max_offer_ngn from offer_calcs where acquisition_id = $1`, [id])).rows[0]!;
    expect(Number(kept.max_offer_ngn)).toBe(50000000);
    await expect(t.as(member, `insert into offer_calcs (acquisition_id, inputs, results, max_offer_ngn, created_by)
      values ($1, '{}', '{}', 1, $2)`, [id, MEMBER])).rejects.toThrow();
  });

  it("sums pipeline value by stage from the best known figure", async () => {
    const rows = await t.as<{ stage: string; deals: number; value_ngn: string }>(staff, `select * from acquisition_pipeline`);
    const sold = rows.find((r) => r.stage === "sold");
    expect(sold?.deals).toBe(1);
    expect(Number(sold?.value_ngn)).toBe(148000000);
  });
});

describe("retention", () => {
  it("finds declined submissions older than 24 months, never converted ones", async () => {
    const oldDeclined = await submit();
    const oldConverted = await submit();
    await t.as(staff, `select convert_submission($1)`, [oldConverted]);
    await t.db.query(`update sell_submissions set status = 'declined', created_at = now() - interval '25 months' where id = $1`, [oldDeclined]);
    await t.db.query(`update sell_submissions set created_at = now() - interval '25 months' where id = $1`, [oldConverted]);
    await t.as("service", `insert into sell_submission_photos (submission_id, path) values ($1, $2)`, [oldDeclined, `${oldDeclined}/a.jpg`]);
    const rows = await t.as<{ id: string; photo_paths: string[] }>("service", `select * from expired_sell_submissions()`);
    expect(rows.map((r) => r.id)).toEqual([oldDeclined]);
    expect(rows[0]!.photo_paths).toEqual([`${oldDeclined}/a.jpg`]);
    await expect(t.as(staff, `select * from expired_sell_submissions()`)).rejects.toThrow();
  });
});

describe("sample data script", () => {
  it("loads cleanly, marks every row as sample and removes cleanly", async () => {
    const { readFileSync } = await import("node:fs");
    const fresh = await createDb();
    await fresh.db.exec(`insert into areas (city_slug, slug, name) values
      ('abuja','jabi','Jabi'),('abuja','wuse-2','Wuse 2'),('abuja','kubwa','Kubwa'),('abuja','lokogoma','Lokogoma'),('abuja','gwarinpa','Gwarinpa'),('abuja','guzape','Guzape')`);
    await fresh.db.exec(readFileSync(new URL("../samples/phase-3-distressed-sample.sql", import.meta.url), "utf8"));
    const counts = (await fresh.db.query<{ subs: number; deals: number; not_sample: number }>(
      `select (select count(*)::int from sell_submissions) subs, (select count(*)::int from acquisitions) deals,
              (select count(*)::int from acquisitions where not is_sample) + (select count(*)::int from sell_submissions where not is_sample) not_sample`)).rows[0]!;
    expect(counts).toEqual({ subs: 3, deals: 6, not_sample: 0 });

    // Moving a sample deal to Listed during review creates a sample listing with history; purge removes it all.
    const [u] = (await fresh.db.query<{ id: string }>(`select gen_random_uuid() id`)).rows;
    await fresh.addUser(u!.id, { staff: true });
    await fresh.as({ user: u!.id }, `update acquisitions set listing_title = 'Renovated four bedroom terrace in Gwarinpa', list_price_ngn = 195000000,
      stage = 'listed' where ref = 'D-SMPL05'`);
    await expect(fresh.as({ user: u!.id }, `delete from acquisitions where ref = 'D-SMPL05'`)).resolves.toHaveLength(0); // no delete policy
    await expect(fresh.db.query(`delete from acquisitions where ref = 'D-SMPL05'`)).rejects.toThrow(/append-only/);
    const [{ purge_sample_data: removed }] = await fresh.as<{ purge_sample_data: Record<string, number> }>({ user: u!.id }, `select purge_sample_data()`) as [{ purge_sample_data: Record<string, number> }];
    expect(removed).toMatchObject({ deals: 6, submissions: 3, listings: 1 });
    const left = (await fresh.db.query<{ n: number }>(`select (select count(*)::int from acquisitions) + (select count(*)::int from sell_submissions)
      + (select count(*)::int from listings) + (select count(*)::int from acquisition_activity) n`)).rows[0]!;
    expect(left.n).toBe(0);
  });

  it("purging samples never touches real records", async () => {
    const realDeal = await deal();
    await t.as(staff, `select purge_sample_data()`);
    expect(await t.as(staff, `select id from acquisitions where id = $1`, [realDeal])).toHaveLength(1);
    await expect(t.as(member, `select purge_sample_data()`)).rejects.toThrow(/Staff only/);
  });
});
