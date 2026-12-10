import { decodeContact, verifyUnsubscribe } from "@/lib/outreach";
import { suppress, unsubscribeSecret } from "@/lib/suppression";

/**
 * One-click unsubscribe (RFC 8058): mail apps POST here from the List-Unsubscribe header
 * without opening a page. The link is signed for one contact, so it can't stop anyone else.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const contact = decodeContact(url.searchParams.get("c") ?? "");
  if (!contact || !verifyUnsubscribe(contact, url.searchParams.get("s") ?? "", unsubscribeSecret())) {
    return new Response("invalid link", { status: 400 });
  }
  const ok = await suppress(contact, "unsubscribe_page", "One-click unsubscribe");
  return new Response(ok ? "unsubscribed" : "error", { status: ok ? 200 : 500 });
}
