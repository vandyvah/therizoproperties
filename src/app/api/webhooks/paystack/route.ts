import { handlePaymentWebhook } from "@/lib/billing";
import { paystack } from "@/lib/payments/paystack";
import { supabaseAdmin } from "@/lib/supabase/server";
import { sendPaymentReceipt } from "@/lib/notify";

/** Paystack → POST here. Signature checked on the raw body before anything else. */
export async function POST(request: Request) {
  const raw = await request.text();
  const db = supabaseAdmin();
  const result = await handlePaymentWebhook(db, paystack(), raw, request.headers.get("x-paystack-signature"));
  if (result.body === "paid") {
    const reference = JSON.parse(raw)?.data?.reference as string | undefined;
    if (reference) await sendPaymentReceipt(db, reference).catch(() => undefined);
  }
  return new Response(result.body, { status: result.status });
}
