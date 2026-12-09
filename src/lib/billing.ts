import "server-only";
import { randomBytes } from "node:crypto";
import type { PaymentProvider, WebhookEvent } from "@/lib/payments/provider";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface PlanRow {
  id: string;
  code: string;
  kind: "verification" | "listing" | "boost" | "subscription";
  name: string;
  summary: string;
  price_ngn: number;
  duration_days: number | null;
  active: boolean;
}

export const newReference = () => `THZ-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`;

/**
 * Which plans may be bought together for one listing: at most one verification fee,
 * at most one listing period and at most one boost. Amounts always come from the
 * plans table, never from the browser.
 */
export function validateCart(codes: string[], plans: PlanRow[]): { ok: true; lines: PlanRow[]; total: number } | { ok: false; error: string } {
  const unique = [...new Set(codes)];
  if (!unique.length) return { ok: false, error: "Choose at least one item." };
  const lines: PlanRow[] = [];
  for (const c of unique) {
    const p = plans.find((x) => x.code === c && x.active);
    if (!p) return { ok: false, error: "One of the items is no longer available. Refresh the page and try again." };
    if (p.kind === "subscription") return { ok: false, error: "Subscriptions are bought from the plans page." };
    lines.push(p);
  }
  for (const kind of ["verification", "listing", "boost"] as const) {
    if (lines.filter((l) => l.kind === kind).length > 1) return { ok: false, error: `Choose only one ${kind === "listing" ? "listing period" : kind}.` };
  }
  return { ok: true, lines, total: lines.reduce((s, l) => s + Number(l.price_ngn), 0) };
}

/**
 * Handles one signed webhook delivery. Steps: record it (the unique event id makes a
 * replay a no-op), re-verify the transaction with the provider's API, then grant what
 * was bought in a single database transaction (fulfil_order). Returns an HTTP status.
 */
export async function handlePaymentWebhook(
  db: SupabaseClient,
  provider: PaymentProvider,
  rawBody: string,
  signature: string | null,
): Promise<{ status: number; body: string }> {
  const event: WebhookEvent | null = provider.parseWebhook(rawBody, signature);
  if (!event) return { status: 401, body: "invalid signature" };

  const { data: inserted, error: insErr } = await db
    .from("webhook_events")
    .upsert({ provider: provider.name, event_id: event.id, event_type: event.type, payload: event.raw }, { onConflict: "provider,event_id", ignoreDuplicates: true })
    .select("id");
  if (insErr) return { status: 500, body: "could not record event" };
  if (!inserted?.length) {
    // Seen before. Only retry if the earlier attempt didn't finish.
    const { data: prev } = await db.from("webhook_events").select("processed_at").eq("provider", provider.name).eq("event_id", event.id).single();
    if (prev?.processed_at) return { status: 200, body: "duplicate" };
  }

  const finish = (error: string | null) =>
    db.from("webhook_events").update({ processed_at: error ? null : new Date().toISOString(), error }).eq("provider", provider.name).eq("event_id", event.id);

  if (event.type !== "charge.success" || !event.reference) {
    await finish(null);
    return { status: 200, body: "ignored" };
  }

  try {
    const tx = await provider.verify(event.reference); // never trust the webhook body for the amount
    const { data, error } = await db.rpc("fulfil_order", {
      _reference: tx.reference,
      _provider: provider.name,
      _status: tx.status,
      _amount_kobo: tx.amountKobo,
      _currency: tx.currency,
      _channel: tx.channel ?? null,
      _paid_at: tx.paidAt ?? null,
      _raw: tx.raw as object,
    });
    if (error) throw new Error(error.message);
    await finish(null);
    return { status: 200, body: String(data) };
  } catch (e) {
    await finish(e instanceof Error ? e.message : String(e));
    return { status: 500, body: "processing failed" }; // the provider will retry
  }
}
