import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutForm, type PlanOption } from "@/components/account/checkout-form";
import { requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Pay", description: "Pay for verification and listing.", path: "/account/listings", noindex: true });

export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/account/listings/${id}/pay`);
  const sb = await supabaseServer();
  const { data: l } = await sb.from("listings").select("id, title, status").eq("id", id).eq("lister_id", user.id).maybeSingle();
  if (!l) notFound();
  const [{ data: plans }, { data: fee }, { data: sample }] = await Promise.all([
    sb.from("plans").select("code, kind, name, summary, price_ngn, duration_days").eq("active", true).neq("kind", "subscription").order("sort"),
    sb.from("entitlements").select("id").eq("listing_id", id).eq("kind", "verification").limit(1),
    sb.from("settings").select("value").eq("key", "prices_are_sample").maybeSingle(),
  ]);
  const verifiedOrInProgress = ["in_verification", "approved", "live", "expired"].includes(l.status);
  const needsFee = !fee?.length && !verifiedOrInProgress;
  const canPay = !["draft", "withdrawn", "sold", "rejected"].includes(l.status);

  return (
    <div className="max-w-2xl">
      <Link href={`/account/listings/${id}`} className="text-sm text-ink-600 hover:underline">← {l.title}</Link>
      <h1 className="mt-3 font-display text-4xl text-ink-950">Pay</h1>
      {sample?.value === true && <p className="mt-3 rounded-[9px] bg-brass-100 p-3 text-sm text-brass-700">Sample prices. Final prices will be set before launch.</p>}
      {!canPay ? (
        <p className="mt-6 text-ink-700">Submit the listing for verification first. <Link className="font-semibold text-verified-700 underline" href={`/account/listings/${id}`}>Back to the listing</Link></p>
      ) : (
        <div className="mt-8"><CheckoutForm listingId={id} plans={(plans ?? []) as PlanOption[]} needsFee={needsFee} allowPeriod /></div>
      )}
    </div>
  );
}
