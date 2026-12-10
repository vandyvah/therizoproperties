import { createHash } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDb } from "./harness";

const STAFF = "55555555-5555-4555-8555-555555555555";
const OWNER = "66666666-6666-4666-8666-666666666666";
const OTHER = "77777777-7777-4777-8777-777777777777";
const staff = { user: STAFF };
const owner = { user: OWNER };
const other = { user: OTHER };

let t: Awaited<ReturnType<typeof createDb>>;
let areaId: string;

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
const EMAIL_BODY = "Hello, this is Therizo, a verified property platform in Abuja. To stop these emails, unsubscribe here.";
const SMS_BODY = "Hello from Therizo about your property in Gwarinpa. Reply STOP to opt out.";

const lead = async (contact: { email?: string; phone?: string } = {}) => {
  const [l] = await t.as<{ id: string }>(staff,
    `insert into property_leads (source_key, source_url, found_at, title, city_slug, area_id, kind, price_ngn,
       contact_email, contact_phone, contact_source_url)
     values ('research', 'https://example.ng/notice/1', now(), '4-bed terrace, distress sale', 'abuja', $1, 'terrace', 90000000,
       $2, $3, case when $2::text is null and $3::text is null then null else 'https://example.ng/notice/1' end) returning id`,
    [areaId, contact.email ?? null, contact.phone ?? null]);
  return l!.id;
};
const message = async (leadId: string, channel: "email" | "sms", recipient: string, body = channel === "email" ? EMAIL_BODY : SMS_BODY) => {
  const [m] = await t.as<{ id: string }>(staff,
    `insert into outreach_messages (property_lead_id, channel, recipient, body) values ($1, $2, $3, $4) returning id`,
    [leadId, channel, recipient, body]);
  return m!.id;
};
const setStatus = (who: Parameters<typeof t.as>[0], id: string, status: string) =>
  t.as(who, `update outreach_messages set status = $2 where id = $1`, [id, status]);
const setting = (key: string, value: unknown) =>
  t.db.query(`insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value`, [key, JSON.stringify(value)]);

beforeAll(async () => {
  t = await createDb();
  await t.addUser(STAFF, { staff: true });
  await t.addUser(OWNER);
  await t.addUser(OTHER);
  const [a] = await t.as<{ id: string }>("service",
    `insert into areas (city_slug, slug, name) values ('abuja', 'gwarinpa', 'Gwarinpa') returning id`);
  areaId = a!.id;
});

beforeEach(async () => {
  await setting("outreach_paused", false);
  await setting("outreach_auto_send", { email: true, sms: true, whatsapp: false });
  await setting("outreach_daily_cap", { email: 40, sms: 20, whatsapp: 20 });
  await setting("outreach_quiet_hours", { start: 0, end: 0 }); // no quiet hours unless a test sets them
});

describe("sonar leads", () => {
  it("are staff-only", async () => {
    const id = await lead();
    expect(await t.as("anon", `select id from property_leads where id = $1`, [id])).toHaveLength(0);
    expect(await t.as(owner, `select id from property_leads where id = $1`, [id])).toHaveLength(0);
    await expect(t.as(owner, `insert into property_leads (source_key, source_url, found_at, title)
      values ('manual', 'https://x.ng', now(), 'x')`)).rejects.toThrow();
    expect(await t.as(staff, `select id from property_leads where id = $1`, [id])).toHaveLength(1);
  });

  it("keep a contact only with the URL where it was published", async () => {
    await expect(t.as(staff, `insert into property_leads (source_key, source_url, found_at, title, contact_phone)
      values ('manual', 'https://x.ng/a', now(), 'Plot for sale', '08030000000')`)).rejects.toThrow(/contact_needs_its_source/);
    await expect(t.as(staff, `insert into property_leads (source_key, source_url, found_at, title)
      values ('manual', 'not a link', now(), 'Plot for sale')`)).rejects.toThrow();
  });

  it("hash phones and emails the same way however they are written", async () => {
    const [r] = await t.db.query<{ a: boolean; b: boolean; c: boolean }>(`select
      contact_hash('0803 000 0000') = contact_hash('+234 803 000 0000') as a,
      contact_hash(' Ada@Example.NG ') = contact_hash('ada@example.ng') as b,
      contact_hash('ada@example.ng') = $1 as c`, [sha("ada@example.ng")]).then((x) => x.rows);
    expect(r).toEqual({ a: true, b: true, c: true });
  });
});

describe("outreach", () => {
  it("must name Therizo and carry the opt-out line before it is queued", async () => {
    const l = await lead({ email: "seller1@example.ng", phone: "08031110001" });
    const noName = await message(l, "email", "seller1@example.ng", "Hello, we buy houses for cash. To stop, unsubscribe here.");
    await expect(setStatus(staff, noName, "queued")).rejects.toThrow(/from Therizo/);
    const noUnsub = await message(l, "email", "seller1@example.ng", "Hello, Therizo here about your property listing in Abuja.");
    await expect(setStatus(staff, noUnsub, "queued")).rejects.toThrow(/unsubscribe/);
    const noStop = await message(l, "sms", "08031110001", "Hello from Therizo about your property in Gwarinpa.");
    await expect(setStatus(staff, noStop, "queued")).rejects.toThrow(/STOP/);
    const ok = await message(l, "sms", "08031110001");
    await setStatus(staff, ok, "queued");
  });

  it("is staff-only: members can neither read nor send it", async () => {
    const l = await lead({ email: "seller2@example.ng" });
    const m = await message(l, "email", "seller2@example.ng");
    expect(await t.as(owner, `select id from outreach_messages where id = $1`, [m])).toHaveLength(0);
    await setStatus(owner, m, "sent"); // RLS: no row is visible, so nothing changes
    const [row] = await t.db.query<{ status: string }>(`select status from outreach_messages where id = $1`, [m]).then((r) => r.rows);
    expect(row!.status).toBe("draft");
  });

  it("stops everything when outreach is paused", async () => {
    const l = await lead({ email: "seller3@example.ng" });
    const m = await message(l, "email", "seller3@example.ng");
    await setting("outreach_paused", true);
    await expect(setStatus("service", m, "sent")).rejects.toThrow(/paused/);
    await expect(setStatus(staff, m, "sent")).rejects.toThrow(/paused/);
  });

  it("the sending job obeys the channel switch and quiet hours; staff sending obeys the cap", async () => {
    const l = await lead({ email: "seller4@example.ng" });
    const m = await message(l, "email", "seller4@example.ng");
    await setting("outreach_auto_send", { email: false, sms: false, whatsapp: false });
    await expect(setStatus("service", m, "sent")).rejects.toThrow(/switched off/);
    await setting("outreach_auto_send", { email: true, sms: false, whatsapp: false });
    await setting("outreach_quiet_hours", { start: 0, end: 24 });
    await expect(setStatus("service", m, "sent")).rejects.toThrow(/Quiet hours/);
    await setting("outreach_quiet_hours", { start: 0, end: 0 });
    await setStatus("service", m, "sent");
    const [row] = await t.db.query<{ sent_at: string | null }>(`select sent_at from outreach_messages where id = $1`, [m]).then((r) => r.rows);
    expect(row!.sent_at).not.toBeNull();

    const sentToday = (await t.db.query<{ n: number }>(`select outreach_sent_today('email') as n`)).rows[0]!.n;
    await setting("outreach_daily_cap", { email: sentToday, sms: 20, whatsapp: 20 });
    const m2 = await message(l, "email", "seller4@example.ng");
    await expect(setStatus(staff, m2, "sent")).rejects.toThrow(/cap/);
  });
});

describe("suppression (opt-out)", () => {
  it("is permanent, cancels waiting messages, marks the lead and blocks every later message", async () => {
    const l = await lead({ phone: "08032220002" });
    const waiting = await message(l, "sms", "+234 803 222 0002");
    await setStatus(staff, waiting, "queued");
    await t.as(staff, `insert into suppression_list (contact_hash, kind, source) values (contact_hash('0803 222 0002'), 'phone', 'staff')`);

    const rows = await t.db.query<{ status: string }>(`select status from outreach_messages where id = $1`, [waiting]).then((r) => r.rows);
    expect(rows[0]!.status).toBe("cancelled");
    const [ld] = await t.db.query<{ stage: string }>(`select stage from property_leads where id = $1`, [l]).then((r) => r.rows);
    expect(ld!.stage).toBe("opted_out");

    const again = await message(l, "sms", "08032220002");
    await expect(setStatus(staff, again, "queued")).rejects.toThrow(/opted out/);
    await t.as(staff, `delete from suppression_list where contact_hash = contact_hash('08032220002')`); // RLS: nothing to delete
    await expect(t.as("service", `delete from suppression_list where contact_hash = contact_hash('08032220002')`)).rejects.toThrow(/append-only/);
  });

  it("a STOP reply opts the sender out; any other reply moves the lead to replied", async () => {
    const l = await lead({ email: "seller5@example.ng" });
    await t.as(staff, `insert into outreach_replies (property_lead_id, channel, from_contact, body) values ($1, 'email', 'seller5@example.ng', 'Yes, call me')`, [l]);
    expect((await t.db.query<{ stage: string }>(`select stage from property_leads where id = $1`, [l])).rows[0]!.stage).toBe("replied");

    await t.as(staff, `insert into outreach_replies (property_lead_id, channel, from_contact, body) values ($1, 'sms', '08033330003', ' stop ')`, [l]);
    const [s] = await t.db.query<{ n: number }>(`select count(*)::int as n from suppression_list where contact_hash = contact_hash('+2348033330003')`).then((r) => r.rows);
    expect(s!.n).toBe(1);
  });
});

describe("consent before publish", () => {
  const consentLink = async (leadId: string, opts: { expired?: boolean } = {}) => {
    const token = `tok-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    await t.as(staff, `insert into consent_requests (token_hash, property_lead_id, expires_at, created_by)
      values ($1, $2, now() + ($3 || ' days')::interval, $4)`, [sha(token), leadId, opts.expired ? "-1" : "14", STAFF]);
    return token;
  };
  const consent = (who: Parameters<typeof t.as>[0], token: string) =>
    t.as<{ id: string }>(who, `select complete_consent($1, 'Ada Obi', 'owner', 'I own this property and agree to list it on Therizo.',
      'Four bedroom terrace in Gwarinpa', 'terrace', 'buy', 90000000, 'Certificate of Occupancy (C of O)', $2, 4::smallint) as id`, [token, areaId]);

  it("the public link shows only the property facts, and a wrong token shows nothing", async () => {
    const l = await lead({ email: "seller6@example.ng" });
    const token = await consentLink(l);
    const [row] = await t.as<Record<string, unknown>>("anon", `select * from consent_lookup($1)`, [token]);
    expect(row!.status).toBe("open");
    expect(row!.area_name).toBe("Gwarinpa");
    expect(Object.keys(row!)).not.toContain("contact_email");
    expect(await t.as("anon", `select * from consent_lookup('nope')`)).toHaveLength(0);
    expect(await t.as("anon", `select id from consent_requests`)).toHaveLength(0);
  });

  it("creates the owner's own draft listing, once, and only for a signed-in user", async () => {
    const l = await lead({ email: "seller7@example.ng" });
    const token = await consentLink(l);
    await expect(consent("anon", token)).rejects.toThrow();
    const [{ id }] = (await consent(owner, token)) as [{ id: string }];
    const [listing] = await t.db.query<{ status: string; source: string; lister_id: string }>(
      `select status, source, lister_id from listings where id = $1`, [id]).then((r) => r.rows);
    expect(listing).toEqual({ status: "draft", source: "sonar_consented", lister_id: OWNER });
    expect((await t.db.query<{ stage: string }>(`select stage from property_leads where id = $1`, [l])).rows[0]!.stage).toBe("consented");

    await expect(consent(other, token)).rejects.toThrow(/already given/);
    // With consent recorded, the owner can send it for verification like any listing.
    await t.as(owner, `update listings set status = 'submitted' where id = $1`, [id]);
    expect((await t.db.query<{ status: string }>(`select status from listings where id = $1`, [id])).rows[0]!.status).toBe("submitted");
  });

  it("rejects an expired link", async () => {
    const l = await lead();
    const token = await consentLink(l, { expired: true });
    await expect(consent(owner, token)).rejects.toThrow(/expired/);
  });

  it("a sonar listing can't be made outside the consent flow, and can't leave draft without consent", async () => {
    await expect(t.as(owner, `insert into listings (lister_id, source, title, slug, purpose, kind, price_ngn, title_type, city_slug, area_id)
      values ($1, 'sonar_consented', 'Four bedroom terrace in Gwarinpa', 'x', 'buy', 'terrace', 1000000, 'C of O', 'abuja', $2)`, [OWNER, areaId]))
      .rejects.toThrow(/Not allowed/);
    await expect(t.as("service", `insert into listings (source, title, slug, purpose, kind, price_ngn, title_type, city_slug, area_id, status)
      values ('sonar_consented', 'Four bedroom terrace in Gwarinpa', 'x', 'buy', 'terrace', 1000000, 'C of O', 'abuja', $1, 'submitted')`, [areaId]))
      .rejects.toThrow(/owner's draft/);
    const [l] = await t.as<{ id: string }>("service", `insert into listings (source, title, slug, purpose, kind, price_ngn, title_type, city_slug, area_id)
      values ('sonar_consented', 'Four bedroom terrace in Gwarinpa', 'x', 'buy', 'terrace', 1000000, 'C of O', 'abuja', $1) returning id`, [areaId]);
    await expect(t.as(staff, `update listings set status = 'in_verification' where id = $1`, [l!.id])).rejects.toThrow(/recorded consent/);
    await expect(t.as("service", `update listings set status = 'in_verification' where id = $1`, [l!.id])).rejects.toThrow(/recorded consent/);
  });
});

describe("internal functions", () => {
  it("are not callable by the public or by members", async () => {
    await expect(t.as("anon", `select setting('outreach_paused')`)).rejects.toThrow(/permission denied/);
    await expect(t.as(owner, `select is_suppressed('a@b.ng')`)).rejects.toThrow(/permission denied/);
    await expect(t.as(owner, `select outreach_block_reason('email', true)`)).rejects.toThrow(/permission denied/);
    await expect(t.as(owner, `select llm_spend_today()`)).rejects.toThrow(/permission denied/);
  });
});

describe("staff inbox (public forms)", () => {
  const item = async (kind: string, listingId: string | null = null) => {
    const [r] = await t.as<{ id: string }>("service",
      `insert into inbox_items (kind, listing_id, name, email, body) values ($1, $2, 'Ada', 'ada@example.ng', 'Is it still available?') returning id`,
      [kind, listingId]);
    return r!.id;
  };

  it("is hidden from the public; a lister sees only enquiries about their own listings", async () => {
    const [mine] = await t.as<{ id: string }>("service", `insert into listings (lister_id, title, slug, purpose, kind, price_ngn, title_type, city_slug, area_id)
      values ($1, 'Three bedroom flat in Gwarinpa', 'x', 'buy', 'apartment', 50000000, 'C of O', 'abuja', $2) returning id`, [OWNER, areaId]);
    const enquiry = await item("enquiry", mine!.id);
    const report = await item("listing_report", mine!.id);
    const contact = await item("contact");
    expect(await t.as("anon", `select id from inbox_items`)).toHaveLength(0);
    expect((await t.as<{ id: string }>(owner, `select id from inbox_items`)).map((r) => r.id)).toEqual([enquiry]);
    expect(await t.as(other, `select id from inbox_items`)).toHaveLength(0);
    await expect(t.as("anon", `insert into inbox_items (kind, body) values ('contact', 'hi')`)).rejects.toThrow();
    await t.as(owner, `update inbox_items set status = 'closed' where id = $1`, [enquiry]); // no update policy: nothing changes
    expect((await t.db.query<{ status: string }>(`select status from inbox_items where id = $1`, [enquiry])).rows[0]!.status).toBe("new");
    expect((await t.as(staff, `select id from inbox_items where id in ($1, $2, $3)`, [enquiry, report, contact]))).toHaveLength(3);
  });

  it("a report can't be closed without saying what was decided", async () => {
    const report = await item("listing_report");
    await expect(t.as(staff, `update inbox_items set status = 'closed' where id = $1`, [report])).rejects.toThrow(/what was decided/);
    await t.as(staff, `update inbox_items set status = 'closed', resolution = 'Checked: listing is genuine' where id = $1`, [report]);
    const [r] = (await t.db.query<{ closed_at: string | null }>(`select closed_at from inbox_items where id = $1`, [report])).rows;
    expect(r!.closed_at).not.toBeNull();
  });

  it("closed items past retention are purged by the daily job only", async () => {
    const old = await item("contact");
    await t.db.query(`update inbox_items set status = 'closed', closed_at = now() - interval '25 months' where id = $1`, [old]);
    await t.db.query(`update inbox_items set closed_at = now() - interval '25 months' where id = $1`, [old]);
    await expect(t.as(staff, `select purge_closed_inbox()`)).rejects.toThrow(/permission denied/);
    await t.as("service", `select purge_closed_inbox()`);
    expect(await t.db.query(`select id from inbox_items where id = $1`, [old]).then((r) => r.rows)).toHaveLength(0);
  });
});

describe("outreach retention", () => {
  it("deletes stale leads with their messages, keeps deals and listings, and never forgets an opt-out", async () => {
    const stale = await lead({ email: "old1@example.ng" });
    await t.as(staff, `insert into outreach_messages (property_lead_id, channel, recipient, body) values ($1, 'email', 'old1@example.ng', $2)`, [stale, EMAIL_BODY]);
    await t.as(staff, `insert into suppression_list (contact_hash, kind, source) values (contact_hash('old1@example.ng'), 'email', 'staff')`);
    const kept = await lead({ email: "old2@example.ng" });
    const [d] = await t.as<{ id: string }>(staff, `insert into acquisitions (title, source, created_by) values ('From a lead', 'sonar', $1) returning id`, [STAFF]);
    await t.as(staff, `update property_leads set acquisition_id = $2 where id = $1`, [kept, d!.id]);
    await t.db.query(`alter table property_leads disable trigger property_leads_touch`);
    await t.db.query(`update property_leads set updated_at = now() - interval '13 months' where id in ($1, $2)`, [stale, kept]);
    await t.db.query(`alter table property_leads enable trigger property_leads_touch`);
    await expect(t.as(staff, `select purge_old_outreach()`)).rejects.toThrow(/permission denied/);
    await t.as("service", `select purge_old_outreach()`);
    expect((await t.db.query(`select id from property_leads where id = $1`, [stale])).rows).toHaveLength(0);
    expect((await t.db.query(`select id from outreach_messages where property_lead_id = $1`, [stale])).rows).toHaveLength(0);
    expect((await t.db.query(`select id from property_leads where id = $1`, [kept])).rows).toHaveLength(1);
    expect((await t.db.query(`select 1 from suppression_list where contact_hash = contact_hash('old1@example.ng')`)).rows).toHaveLength(1);
  });
});
