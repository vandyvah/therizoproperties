import Link from "next/link";
import { Container, PageHero } from "@/components/ui/layout";
import { buttonClass } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { getUser, getProfile } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";
import { formatNgn, TYPE_LABEL } from "@/lib/format";
import { CONSENT_TEXT } from "@/lib/consent";
import { SITE } from "@/lib/site";
import type { PropertyType } from "@/lib/types";
import { ConsentForm } from "./consent-form";

export const metadata = pageMetadata({ title: "Your consent to list", description: "Give or decline consent to list your property on Therizo.", path: "/consent", noindex: true });

interface Lookup { lead_ref: string; title: string; city_slug: string | null; area_id: string | null; area_name: string | null; kind: PropertyType | null; purpose: "buy" | "rent"; bedrooms: number | null; title_type: string | null; price_ngn: number | null; status: "open" | "completed" | "expired" | "revoked" }

export default async function ConsentPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!supabaseConfigured()) return <Shell><p className="text-ink-700">Consent links work once the site is connected to its database.</p></Shell>;
  const sb = await supabaseServer();
  const { data } = await sb.rpc("consent_lookup", { _token: token });
  const lead = (data as Lookup[] | null)?.[0];
  if (!lead) return <Shell><p className="text-lg text-ink-800">This link isn&apos;t valid. If Therizo contacted you, reply to that message and we&apos;ll send a new one, or call {SITE.phone}.</p></Shell>;
  if (lead.status !== "open") {
    const msg = { completed: "You've already given consent with this link. Thank you. Manage the listing from your account.", expired: "This link has expired. Reply to our message and we'll send a new one.", revoked: "This link was withdrawn. Contact us if you'd still like to list.", open: "" }[lead.status];
    return <Shell><p className="text-lg text-ink-800">{msg}</p>{lead.status === "completed" && <Link href="/account" className={buttonClass("primary", "md", "mt-6")}>Go to your account</Link>}</Shell>;
  }

  const user = await getUser();
  const profile = user ? await getProfile() : null;
  const { data: areas } = await sb.from("areas").select("id, name, city_slug").order("name");
  const next = `/consent/${token}`;
  return (
    <Shell>
      <section aria-labelledby="facts" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-6">
        <p className="text-sm text-ink-600">Reference {lead.lead_ref}</p>
        <h2 id="facts" className="mt-1 font-display text-2xl text-ink-950">{lead.title}</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          <Row k="Where" v={[lead.area_name, lead.city_slug?.replace("-", " ")].filter(Boolean).join(", ") || "Not stated"} />
          <Row k="Type" v={lead.kind ? `${TYPE_LABEL[lead.kind]}${lead.bedrooms ? `, ${lead.bedrooms} bedrooms` : ""}` : "Not stated"} />
          <Row k="Price we saw" v={lead.price_ngn ? formatNgn(lead.price_ngn) : "Not stated"} />
          <Row k="Title we saw" v={lead.title_type ?? "Not stated"} />
        </dl>
        <p className="mt-4 text-sm text-ink-700">These are the details from the public advert where we saw your property. You can correct them below.</p>
      </section>

      <section aria-labelledby="means" className="mt-8">
        <h2 id="means" className="font-display text-2xl text-ink-950">What you&apos;re agreeing to</h2>
        <p className="mt-3 leading-relaxed text-ink-800">{CONSENT_TEXT}</p>
        <p className="mt-3 text-sm text-ink-700">Saying no is fine: just close this page and we won&apos;t contact you again about it. To stop all messages from us, <Link className="underline underline-offset-4" href="/unsubscribe">unsubscribe</Link>.</p>
      </section>

      <section aria-labelledby="give" className="mt-10">
        <h2 id="give" className="font-display text-2xl text-ink-950">Give consent</h2>
        {!user ? (
          <>
            <p className="mt-3 text-ink-800">Your listing will sit in your own Therizo account, where you add photos and documents. Sign in or create a free account first; you&apos;ll come straight back here.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link className={buttonClass("primary")} href={`/sign-up?next=${encodeURIComponent(next)}`}>Create a free account</Link>
              <Link className={buttonClass("secondary")} href={`/sign-in?next=${encodeURIComponent(next)}`}>Sign in</Link>
            </div>
          </>
        ) : (
          <ConsentForm token={token} areas={(areas ?? []).filter((a) => !lead.city_slug || a.city_slug === lead.city_slug)}
            values={{ signer_name: profile?.full_name ?? "", title: lead.title, kind: lead.kind ?? "", purpose: lead.purpose, price_ngn: lead.price_ngn, title_type: lead.title_type ?? "", area_id: lead.area_id ?? "", bedrooms: lead.bedrooms }} />
        )}
      </section>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageHero title="List your property with Therizo" intro="We saw your property advertised and asked whether you'd like to list it. Nothing is published without your consent." />
      <Container size="narrow" className="py-12">{children}</Container>
    </>
  );
}
const Row = ({ k, v }: { k: string; v: string }) => (<div className="flex justify-between gap-4 border-b border-stone-200 py-1.5"><dt className="text-ink-600">{k}</dt><dd className="text-right font-medium capitalize text-ink-950">{v}</dd></div>);
