import { handlePaymentWebhook } from "@/lib/billing";
import { paystack } from "@/lib/payments/paystack";
import { supabaseAdmin } from "@/lib/supabase/server";
import { sendPaymentReceipt } from "@/lib/notify";
import { refreshPublicListings } from "@/lib/public-refresh";

/** Paystack → POST here. Signature checked on the raw body before anything else. */
export async function POST(request: Request) {
  const raw = await request.text();
  const db = supabaseAdmin();
  const result = await handlePaymentWebhook(db, paystack(), raw, request.headers.get("x-paystack-signature"));
  if (result.body === "paid") {
    const reference = JSON.parse(raw)?.data?.reference as string | undefined;
    if (reference) {
      await sendPaymentReceipt(db, reference).catch(() => undefined);
      // A paid, already verified listing goes live here: refresh the public pages and announce it.
      const { data: o } = await db.from("orders").select("listing_id").eq("reference", reference).maybeSingle();
      if (o?.listing_id) await refreshPublicListings([o.listing_id], { announce: true });
    }
  }
  return new Response(result.body, { status: result.status });
}
