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

/** Distressed program: acknowledgement to the seller and an alert to staff. */
export async function notifySellSubmission(db: SupabaseClient, s: { id: string; ref: string; name: string; email: string; property_type: string; address: string; city: string; reason: string; asking_price_ngn: number | null; photos: number }) {
  await sendEmail(db, {
    to: s.email,
    template: "sell_submission_received",
    relatedId: s.id,
    subject: `We have your property details (${s.ref})`,
    text: `Hello ${s.name},

Thank you for telling us about your ${s.property_type} in ${s.address}. Your reference is ${s.ref}.

What happens next: we review every property within two working days. If it fits what we buy, we'll call you to arrange a title check and an inspection, with your permission, and then make a written offer. There is no obligation and no fee.

Please don't send money or original documents to anyone who contacts you claiming to be from Therizo. We only ever contact you from ${SITE.email} or ${SITE.phone}.${sign}`,
  });
  await sendEmail(db, {
    to: STAFF_INBOX,
    template: "staff_sell_submission",
    relatedId: s.id,
    subject: `New Sell to Therizo submission: ${s.property_type}, ${s.city} (${s.ref})`,
    text: `${s.name} submitted a property.

Where: ${s.address} (${s.city})
Reason: ${s.reason}
Asking: ${s.asking_price_ngn ? formatNgn(s.asking_price_ngn) : "open to an offer"}
Photos: ${s.photos}

Review it: ${absoluteUrl(`/command-center/submissions/${s.id}`)}`,
  });
}

export async function notifyStaffOwnedListing(db: SupabaseClient | null, deal: { ref: string; listingId: string; title: string }) {
  await sendEmail(db, {
    to: STAFF_INBOX,
    template: "staff_owned_listing_created",
    relatedId: deal.listingId,
    subject: `Therizo Owned listing to verify: ${deal.title} (${deal.ref})`,
    text: `Deal ${deal.ref} was moved to Listed. Its Therizo Owned listing is waiting for the six checks and is not public yet.

Verify it: ${absoluteUrl(`/command-center/verification/${deal.listingId}`)}`,
  });
}

const INBOX_LABEL: Record<string, string> = {
  enquiry: "Enquiry", inspection: "Inspection request", listing_report: "Listing report", fraud_report: "Fraud report", contact: "Contact message", materials: "Materials request",
};

/** Public forms: the lister gets enquiries about their live listing; staff get everything. */
export async function notifyInbox(
  db: SupabaseClient,
  item: { id: string; ref: string; kind: string; name?: string | null; email?: string | null; phone?: string | null; topic?: string | null; body: string; listingTitle: string | null },
  lister: { email: string; name: string } | null,
) {
  const label = INBOX_LABEL[item.kind] ?? "Message";
  const who = [item.name, item.email, item.phone].filter(Boolean).join(" · ");
  if (lister) {
    await sendEmail(db, {
      to: lister.email,
      template: `lister_${item.kind}`,
      relatedId: item.id,
      subject: `${label} for "${item.listingTitle}"`,
      text: `Hello ${lister.name},\n\n${item.name ?? "Someone"} ${item.kind === "inspection" ? "would like to inspect" : "has asked about"} your listing "${item.listingTitle}".\n\n${item.body}\n\nContact them: ${who}\n\nReply to them directly. Therizo never asks buyers to pay before an inspection, and neither should you.${sign}`,
    });
  }
  if (item.email) {
    await sendEmail(db, {
      to: item.email,
      template: `ack_${item.kind}`,
      relatedId: item.id,
      subject: `We have your ${label.toLowerCase()} (${item.ref})`,
      text: `Hello${item.name ? ` ${item.name}` : ""},\n\nThank you. Your reference is ${item.ref}. ${
        item.kind === "listing_report" || item.kind === "fraud_report" ? "Our verification team reviews every report, usually within one working day."
          : lister ? "We've passed your message to the lister, who will contact you directly."
          : "We reply within one working day."
      }\n\nTherizo will never ask you to pay a deposit to view a property.${sign}`,
    });
  }
  await sendEmail(db, {
    to: STAFF_INBOX,
    template: `staff_${item.kind}`,
    relatedId: item.id,
    subject: `${label}${item.listingTitle ? `: ${item.listingTitle}` : ""} (${item.ref})`,
    text: `${who || "Anonymous"}${item.topic ? `\nTopic: ${item.topic}` : ""}\n\n${item.body}\n\nOpen the inbox: ${absoluteUrl(`/command-center/inbox/${item.id}`)}`,
  });
}
