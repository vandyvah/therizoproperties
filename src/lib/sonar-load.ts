import "server-only";
import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { contactHash } from "@/lib/outreach";
import { propertyDedupeKey, scorePropertyLead, scoreSupplierLead, supplierDedupeKey, type DutyRate } from "@/lib/sonar-score";
import { RESEARCH_SCHEMA, type ResearchBatch } from "@/lib/sonar-research";

/**
 * Loads leads that Claude researched in chat (owner decision, 2026-12-09) or that staff
 * captured by hand. Each find keeps its source URL and the time it was found; contact details
 * are kept only with the page where they were published, and never for anyone who opted out.
 * Runs with the service role after the caller has checked the user is staff.
 */
export interface LoadResult { runId: string; found: number; created: number; duplicates: number; errors: string[] }

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2);
};
const hash = (s: string) => createHash("sha256").update(s).digest("hex");

export function parseResearch(json: string): { ok: true; batch: ResearchBatch } | { ok: false; message: string } {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { return { ok: false, message: "That isn't valid JSON." }; }
  const parsed = RESEARCH_SCHEMA.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".") || "batch"}: ${i.message}`).join("; ");
    return { ok: false, message: `Not loaded: ${first}` };
  }
  return { ok: true, batch: parsed.data };
}

export async function loadResearch(batch: ResearchBatch, userId: string | null): Promise<LoadResult> {
  const db = supabaseAdmin();
  const { data: run, error: runErr } = await db.from("sonar_runs").insert({
    source_key: batch.source, mode: batch.source === "manual" ? "manual" : "research_in_chat", note: batch.note ?? null, created_by: userId, cost_usd: 0,
  }).select("id").single();
  if (runErr || !run) throw new Error(runErr?.message ?? "Could not start the run");

  const errors: string[] = [];
  let created = 0;
  let duplicates = 0;
  const found = batch.properties.length + batch.suppliers.length;

  const [{ data: areas }, { data: targets }, { data: weights }, { data: suppressed }] = await Promise.all([
    db.from("areas").select("id, slug, name, city_slug"),
    db.from("settings").select("value").eq("key", "sonar_target_areas").maybeSingle(),
    db.from("settings").select("value").eq("key", "sonar_weights").maybeSingle(),
    db.from("suppression_list").select("contact_hash"),
  ]);
  const optedOut = new Set((suppressed ?? []).map((r) => r.contact_hash as string));
  const keep = (v: string | undefined) => (v && !optedOut.has(contactHash(v)) ? v : null);

  for (const [i, p] of batch.properties.entries()) {
    const where = `properties[${i}] (${p.title.slice(0, 40)})`;
    try {
      const area = (areas ?? []).find((a) => a.city_slug === p.city && (a.slug === p.area || a.name.toLowerCase() === p.area?.toLowerCase()));
      const key = propertyDedupeKey({ city_slug: p.city, area_slug: area?.slug ?? null, kind: p.kind ?? null, bedrooms: p.bedrooms ?? null, price_ngn: p.price_ngn ?? null, address_text: p.address });
      const [{ data: sameUrl }, { data: sameKey }] = await Promise.all([
        db.from("property_leads").select("id").eq("source_url", p.source_url).limit(1),
        db.from("property_leads").select("id").eq("dedupe_key", key).limit(1),
      ]);
      if (sameUrl?.length || sameKey?.length) { duplicates++; continue; }

      let areaMedian: number | null = null;
      if (area && !p.est_market_ngn) {
        const { data: prices } = await db.from("listings").select("price_ngn").eq("area_id", area.id).eq("purpose", p.purpose).in("status", ["live", "sold", "expired"]).limit(200);
        areaMedian = median((prices ?? []).map((r) => Number(r.price_ngn)));
      }
      const scored = scorePropertyLead(
        { price_ngn: p.price_ngn ?? null, est_market_ngn: p.est_market_ngn ?? null, city_slug: p.city, area_slug: area?.slug ?? null, title_type: p.title_type ?? null, kind: p.kind ?? null, bedrooms: p.bedrooms ?? null, purpose: p.purpose, signals: p.signals },
        { areaMedianNgn: areaMedian, targetAreas: (targets?.value as string[] | undefined) ?? undefined, weights: (weights?.value as { property?: Record<string, number> } | undefined)?.property },
      );

      const email = keep(p.contact?.email);
      const phone = keep(p.contact?.phone);
      // Same contact on another lead: an agent with several properties. Link it, don't drop it.
      let duplicateOf: string | null = null;
      if (email) duplicateOf = (await db.from("property_leads").select("id").eq("contact_email", email).limit(1)).data?.[0]?.id ?? null;
      if (!duplicateOf && phone) duplicateOf = (await db.from("property_leads").select("id").eq("contact_phone", phone).limit(1)).data?.[0]?.id ?? null;

      const publicFacts = { ...p, contact: undefined }; // contacts live on the lead, never in the raw item
      const { data: item } = await db.from("sonar_items").upsert({
        run_id: run.id, source_key: batch.source, source_url: p.source_url, fetched_at: p.found_at, title: p.title, raw: publicFacts,
        content_hash: hash(`${p.source_url}|${p.title}`),
      }, { onConflict: "content_hash" }).select("id").single();

      const { error } = await db.from("property_leads").insert({
        item_id: item?.id ?? null, source_key: batch.source, source_url: p.source_url, found_at: p.found_at, title: p.title,
        description: p.description ?? null, city_slug: ["abuja", "lagos", "port-harcourt"].includes(p.city) ? p.city : null, area_id: area?.id ?? null,
        address_text: p.address ?? null, kind: p.kind ?? null, purpose: p.purpose, bedrooms: p.bedrooms ?? null, title_type: p.title_type ?? null,
        price_ngn: p.price_ngn ?? null, est_market_ngn: p.est_market_ngn ?? null, signals: p.signals,
        contact_name: email || phone ? p.contact?.name ?? null : null, contact_email: email, contact_phone: phone,
        contact_source_url: email || phone ? p.contact?.source_url ?? p.source_url : null,
        score: scored.score, subscores: scored.subscores, dedupe_key: key, duplicate_of: duplicateOf, is_sample: batch.is_sample,
      });
      if (error) errors.push(`${where}: ${error.message}`); else created++;
    } catch (e) {
      errors.push(`${where}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  if (batch.suppliers.length) {
    const { data: rates } = await db.from("duty_rates").select("category, duty_pct, vat_pct, levies_pct, clearing_pct");
    for (const [i, s] of batch.suppliers.entries()) {
      const where = `suppliers[${i}] (${s.maker})`;
      try {
        const key = supplierDedupeKey(s.maker, s.website ?? null);
        const { data: dup } = await db.from("supplier_leads").select("id").eq("dedupe_key", key).limit(1);
        if (dup?.length) { duplicates++; continue; }
        const rate = (rates ?? []).find((r) => r.category === s.category) as DutyRate | undefined;
        const scored = scoreSupplierLead({
          category: s.category, distributor_status: s.distributor_status, evidence_urls: s.evidence_urls,
          certification_note: s.certification_note ?? null, fob_price_usd: s.fob_price_usd ?? null, freight_usd: s.freight_usd ?? null,
        }, rate ?? null);
        const email = keep(s.contact?.email);
        const { error } = await db.from("supplier_leads").insert({
          source_key: batch.source, found_at: s.found_at, maker: s.maker, country: s.country ?? null, website: s.website ?? null, category: s.category,
          products: s.products ?? null, distributor_status: s.distributor_status, evidence_urls: s.evidence_urls,
          certification_note: s.certification_note ?? null, fob_price_usd: s.fob_price_usd ?? null, freight_usd: s.freight_usd ?? null,
          contact_name: email ? s.contact?.name ?? null : null, contact_email: email, contact_source_url: email ? s.contact?.source_url ?? null : null,
          score: scored.score, subscores: scored.subscores, dedupe_key: key, is_sample: batch.is_sample,
        });
        if (error) errors.push(`${where}: ${error.message}`); else created++;
      } catch (e) {
        errors.push(`${where}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  await db.from("sonar_runs").update({
    finished_at: new Date().toISOString(), items_found: found, leads_created: created, duplicates, errors,
  }).eq("id", run.id);
  return { runId: run.id, found, created, duplicates, errors };
}
