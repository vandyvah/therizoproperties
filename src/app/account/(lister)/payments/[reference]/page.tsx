import { notFound } from "next/navigation";
import { CircleCheck, LoaderCircle, CircleX } from "lucide-react";
import { AutoRefresh } from "@/components/account/auto-refresh";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { formatNgn } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Payment", description: "Payment status.", path: "/account/payments", noindex: true });

/**
 * Paystack sends the buyer back here. This page never marks anything paid: it only
 * shows what the signed webhook has recorded, and waits for it if needed.
 */
export default async function PaymentPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await requireUser();
  const sb = await supabaseServer();
  const { data: o } = await sb.from("orders").select("status, amount_ngn, listing_id, invoices(number)").eq("reference", reference).eq("user_id", user.id).maybeSingle();
  if (!o) notFound();
  const inv = o.invoices as { number: string } | { number: string }[] | null;
  const number = Array.isArray(inv) ? inv[0]?.number : inv?.number;
  const back = o.listing_id ? `/account/listings/${o.listing_id}` : "/account";

  return (
    <div className="max-w-xl">
      {o.status === "paid" ? (
        <div role="status">
          <CircleCheck className="size-10 text-verified-700" aria-hidden />
          <h1 className="mt-4 font-display text-4xl text-ink-950">Payment received</h1>
          <p className="mt-2 text-ink-700">{formatNgn(o.amount_ngn)} paid{number ? `, invoice ${number}` : ""}. A receipt is on its way to your email.</p>
          <ButtonLink href={back} className="mt-6">Back to your listing</ButtonLink>
        </div>
      ) : o.status === "pending" ? (
        <div role="status" aria-live="polite">
          <AutoRefresh />
          <LoaderCircle className="size-10 animate-spin text-ink-600" aria-hidden />
          <h1 className="mt-4 font-display text-4xl text-ink-950">Confirming your payment…</h1>
          <p className="mt-2 text-ink-700">We are waiting for Paystack to confirm it. This usually takes a few seconds; you can leave this page and we&apos;ll email your receipt.</p>
          <p className="mt-4 text-sm text-ink-600">Reference: {reference}</p>
        </div>
      ) : (
        <div role="alert">
          <CircleX className="size-10 text-danger-700" aria-hidden />
          <h1 className="mt-4 font-display text-4xl text-ink-950">Payment not completed</h1>
          <p className="mt-2 text-ink-700">Nothing was charged for this attempt. You can try again.</p>
          <ButtonLink href={back} className="mt-6">Back to your listing</ButtonLink>
        </div>
      )}
    </div>
  );
}
