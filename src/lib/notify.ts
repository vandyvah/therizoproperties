import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/messaging";
import { absoluteUrl, SITE } from "@/lib/site";
import { formatNgn, one } from "@/lib/format";

const STAFF_INBOX = process.env.STAFF_NOTIFY_EMAIL ?? SITE.email;
const sign = `\n\nThe Therizo team\n${SITE.phone} · ${SITE.email}`;

/** Receipt after a verified payment (called by the webhook, never by the browser). */
export async function sendPaymentReceipt(db: SupabaseClient, reference: string) {
  const { data: o } = await db
    .from("orders")
    .select("id, amount_ngn, user_id, listing_id, invoices(number), order_lines(plan_code, amount_ngn), listings(title)")
    .eq("reference", reference)
    .single();
  if (!o) return;
  const { data: p } = await db.from("profiles").select("email, full_name").eq("user_id", o.user_id).single();
  if (!p) return;
  const lines = (o.order_lines as { plan_code: string; amount_ngn: number }[]).map((l) => `- ${l.plan_code}: ${formatNgn(l.amount_ngn)}`).join("\n");
  const inv = (o.invoices as { number: string }[] | { number: string } | null);
  const number = Array.isArray(inv) ? inv[0]?.number : inv?.number;
  const title = one(o.listings as { title: string }[] | null)?.title;
  await sendEmail(db, {
    to: p.email,
    template: "payment_receipt",
    relatedId: o.id,
    subject: `Payment received: ${formatNgn(o.amount_ngn)}${number ? ` (invoice ${number})` : ""}`,
    text: `Hello ${p.full_name},\n\nThank you. We have received your payment${title ? ` for "${title}"` : ""}.\n\n${lines}\nTotal: ${formatNgn(o.amount_ngn)}\nReference: ${reference}${number ? `\nInvoice: ${number}` : ""}\n\nListing periods start the day your property passes verification, so you never pay for days it isn't live.\n\nYour invoices: ${absoluteUrl("/account/invoices")}${sign}`,
  });
}

export async function notifyStaffSubmitted(db: SupabaseClient | null, listing: { id: string; title: string }) {
  await sendEmail(db, {
    to: STAFF_INBOX,
    template: "staff_listing_submitted",
    relatedId: listing.id,
    subject: `New listing to verify: ${listing.title}`,
    text: `A lister has submitted "${listing.title}" for verification.\n\nOpen it: ${absoluteUrl(`/command-center/verification/${listing.id}`)}`,
  });
}

export async function notifyVerificationOutcome(
  db: SupabaseClient | null,
  to: { email: string; name: string },
  listing: { id: string; title: string },
  outcome: "approved" | "rejected" | "needs_info",
  reason: string | null,
  live: boolean,
) {
  const subject =
    outcome === "approved" ? `Verified: ${listing.title}` : outcome === "rejected" ? `Not approved: ${listing.title}` : `More information needed: ${listing.title}`;
  const body =
    outcome === "approved"
      ? live
        ? "Your property has passed verification and is now live on Therizo with the Verified badge."
        : "Your property has passed verification. Choose a listing period to put it live."
      : outcome === "rejected"
        ? `We could not verify this property.${reason ? `\n\nReason: ${reason}` : ""}`
        : `We need a little more before we can finish verifying this property.${reason ? `\n\nWhat we need: ${reason}` : ""}`;
  await sendEmail(db, {
    to: to.email,
    template: `verification_${outcome}`,
    relatedId: listing.id,
    subject,
    text: `Hello ${to.name},\n\n${body}\n\nManage it: ${absoluteUrl(`/account/listings/${listing.id}`)}${sign}`,
  });
}

export async function notifyExpiring(db: SupabaseClient, to: { email: string; name: string }, listing: { id: string; title: string; expires_at: string }, days: number) {
  await sendEmail(db, {
    to: to.email,
    template: `expiry_reminder_${days}d`,
    relatedId: listing.id,
    subject: days === 1 ? `Last day: "${listing.title}" comes down tomorrow` : `"${listing.title}" comes down in ${days} days`,
    text: `Hello ${to.name},\n\nYour listing "${listing.title}" stays live until ${new Date(listing.expires_at).toUTCString().slice(0, 16)}. Renew it to keep receiving enquiries:\n${absoluteUrl(`/account/listings/${listing.id}/pay`)}${sign}`,
  });
}
