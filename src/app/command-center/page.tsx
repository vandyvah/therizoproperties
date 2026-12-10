import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { daysSince, formatNgn, formatNgnCompact, lagosDate } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Command Center", description: "Therizo staff area.", path: "/command-center", noindex: true });

export default async function CommandCenterPage() {
  const sb = await supabaseServer();
  const count = async (status: string) => (await sb.from("listings").select("id", { count: "exact", head: true }).eq("status", status)).count ?? 0;
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const today = lagosDate();
  const head = { count: "exact" as const, head: true };
  const [live, submitted, inVerification, approved, { data: paid }, { data: oldest }, { count: newSubs }, { data: pipeline },
    { count: inboxNew }, { count: reportsOpen }, { data: leadStages }, { count: queued }, { count: sentToday }, { data: threshold }] = await Promise.all([
    count("live"), count("submitted"), count("in_verification"), count("approved"),
    sb.from("orders").select("amount_ngn").eq("status", "paid").gte("paid_at", monthStart),
    sb.from("listings").select("submitted_at").in("status", ["submitted", "in_verification"]).order("submitted_at").limit(1),
    sb.from("sell_submissions").select("id", { count: "exact", head: true }).in("status", ["new", "reviewing"]),
    sb.from("acquisition_pipeline").select("stage, deals, value_ngn"),
    sb.from("inbox_items").select("id", head).eq("status", "new").in("kind", ["enquiry", "inspection", "contact", "materials"]),
    sb.from("inbox_items").select("id", head).neq("status", "closed").in("kind", ["listing_report", "fraud_report"]),
    sb.from("property_leads").select("stage, score").in("stage", ["new", "reviewing", "contacted", "replied", "consent_sent", "consented"]).limit(2000),
    sb.from("outreach_messages").select("id", head).eq("status", "queued"),
    sb.from("outreach_messages").select("id", head).eq("status", "sent").gte("sent_at", `${today}T00:00:00+01:00`),
    sb.from("settings").select("value").eq("key", "sonar_score_threshold").maybeSingle(),
  ]);
  const minScore = Number(threshold?.value ?? 60);
  const leads = leadStages ?? [];
  const strongNew = leads.filter((l) => l.stage === "new" && l.score >= minScore).length;
  const inConversation = leads.filter((l) => ["contacted", "replied", "consent_sent"].includes(l.stage)).length;
  const openDeals = (pipeline ?? []).filter((p) => !["sold", "dropped"].includes(p.stage));
  const pipelineValue = openDeals.reduce((t, p) => t + Number(p.value_ngn), 0);
  const openCount = openDeals.reduce((t, p) => t + p.deals, 0);
  const revenue = (paid ?? []).reduce((s, o) => s + Number(o.amount_ngn), 0);
  const ageDays = daysSince(oldest?.[0]?.submitted_at);
  const tiles = [
    { label: "Live listings", value: String(live) },
    { label: "Waiting for verification", value: String(submitted + inVerification), href: "/command-center/verification" },
    { label: "Oldest in queue", value: `${ageDays} day${ageDays === 1 ? "" : "s"}` },
    { label: "Verified, not yet paid", value: String(approved) },
    { label: "Revenue this month", value: formatNgn(revenue) },
    { label: "Sell submissions to review", value: String(newSubs ?? 0), href: "/command-center/submissions" },
    { label: `Distressed pipeline (${openCount} open)`, value: formatNgnCompact(pipelineValue), href: "/command-center/deals" },
    { label: "New enquiries and messages", value: String(inboxNew ?? 0), href: "/command-center/inbox" },
    { label: "Open reports (listings and fraud)", value: String(reportsOpen ?? 0), href: "/command-center/inbox?kind=listing_report" },
    { label: `New sonar leads scoring ${minScore}+`, value: String(strongNew), href: "/command-center/sonar" },
    { label: "Sonar leads in conversation", value: String(inConversation), href: "/command-center/sonar?stage=contacted" },
    { label: "Outreach queued", value: String(queued ?? 0), href: "/command-center/sonar" },
    { label: "Outreach sent today", value: String(sentToday ?? 0) },
  ];
  return (
    <div>
      <h1 className="font-display text-4xl text-ink-950">Overview</h1>
      <dl className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-4">
            <dt className="text-sm text-ink-600">{t.label}</dt>
            <dd className="mt-1 font-display text-3xl text-ink-950">{t.href ? <Link href={t.href} className="hover:underline">{t.value}</Link> : t.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
