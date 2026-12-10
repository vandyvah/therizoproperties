import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { contactHash, contactKind, normaliseContact } from "@/lib/outreach";

export const unsubscribeSecret = () => process.env.UNSUBSCRIBE_SECRET ?? "";

/** Adds a contact to the permanent suppression list. Adding it twice is fine. */
export async function suppress(contact: string, source: "unsubscribe_page" | "reply_stop" | "staff" | "data_request", reason?: string): Promise<boolean> {
  const c = normaliseContact(contact);
  if (!c) return false;
  const { error } = await supabaseAdmin().from("suppression_list").upsert(
    { contact_hash: contactHash(c), kind: contactKind(c), source, reason: reason ?? null },
    { onConflict: "contact_hash", ignoreDuplicates: true },
  );
  if (error) console.error("suppress failed", error.message);
  return !error;
}
