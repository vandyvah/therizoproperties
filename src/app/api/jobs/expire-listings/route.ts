import { jobAuthorised } from "@/lib/jobs";
import { notifyExpiring } from "@/lib/notify";
import { supabaseAdmin } from "@/lib/supabase/server";
import { refreshPublicListings } from "@/lib/public-refresh";
import { publishMonthlyEditions } from "@/lib/price-report-store";

/**
 * Daily: expire listings whose period ran out, remind listers 7 days and 1 day ahead, and
 * delete Sell to Therizo submissions past their retention period (NDPA), photos first, and
 * closed inbox items past theirs.
 */
export async function POST(request: Request) {
  if (!jobAuthorised(request)) return new Response("forbidden", { status: 403 });
  const db = supabaseAdmin();
  const { data: expired, error } = await db.rpc("expire_listings");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  // Expired listings leave the site; lapsed verifications already drop out of the view.
  await refreshPublicListings();

  let reminders = 0;
  const now = Date.now();
  for (const days of [7, 1]) {
    const from = new Date(now + (days - 1) * 86_400_000).toISOString();
    const to = new Date(now + days * 86_400_000).toISOString();
    const { data: due } = await db.from("listings").select("id, title, expires_at, lister_id").eq("status", "live").gte("expires_at", from).lt("expires_at", to);
    for (const l of due ?? []) {
      const template = `expiry_reminder_${days}d`;
      const { count } = await db.from("notifications_log").select("id", { count: "exact", head: true })
        .eq("template", template).eq("related_id", l.id).gte("created_at", new Date(now - 3 * 86_400_000).toISOString());
      if (count) continue; // already reminded
      const { data: p } = await db.from("profiles").select("email, full_name").eq("user_id", l.lister_id).single();
      if (!p) continue;
      await notifyExpiring(db, { email: p.email, name: p.full_name }, l, days);
      reminders++;
    }
  }
  let purged = 0;
  const { data: old } = await db.rpc("expired_sell_submissions");
  for (const s of (old ?? []) as { id: string; photo_paths: string[] }[]) {
    if (s.photo_paths.length) {
      const { error: rmErr } = await db.storage.from("sell-photos").remove(s.photo_paths);
      if (rmErr) continue; // keep the record until its photos are gone
    }
    const { error: delErr } = await db.from("sell_submissions").delete().eq("id", s.id);
    if (!delErr) purged++;
  }
  // Closed inbox items past the retention period (NDPA).
  const { data: inboxPurged } = await db.rpc("purge_closed_inbox");
  // Sonar leads untouched for the outreach retention period (opt-outs stay suppressed).
  const { data: outreachPurged } = await db.rpc("purge_old_outreach");
  // First run of each month: freeze that month's price report edition (the dated archive).
  const reports = await publishMonthlyEditions();
  return Response.json({ expired, reminders, purged, inboxPurged, outreachPurged, reports });
}
