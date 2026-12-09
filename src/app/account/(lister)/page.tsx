import Link from "next/link";
import { Plus, Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { StatusPill } from "@/components/account/status-pill";
import { getProfile, requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { formatNgn, one } from "@/lib/format";
import { STATUS_INFO } from "@/lib/listing-status";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "My listings", description: "Your Therizo listings.", path: "/account", noindex: true });

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const user = await requireUser();
  const { notice } = await searchParams;
  const profile = await getProfile();
  const sb = await supabaseServer();
  const { data: listings } = await sb
    .from("listings")
    .select("id, title, status, price_ngn, price_period, expires_at, updated_at, areas(name)")
    .eq("lister_id", user.id)
    .order("updated_at", { ascending: false });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink-950">My listings</h1>
          <p className="mt-1 text-ink-700">Nothing goes live until it is verified and paid for.</p>
        </div>
        <ButtonLink href="/account/listings/new"><Plus className="size-4" aria-hidden /> Add a property</ButtonLink>
      </div>

      {notice === "staff-only" && <p role="status" className="mt-6 rounded-[var(--radius-card)] bg-brass-100 p-4 text-sm text-brass-700">The Command Center is for Therizo staff only.</p>}

      {!profile?.phone_verified_at && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-brass-500/40 bg-brass-100 p-4 text-sm text-ink-900">
          <Phone className="size-4 text-brass-700" aria-hidden />
          <span className="flex-1">Confirm your mobile number before you submit a listing.</span>
          <Link href="/account/verify-phone" className="font-semibold text-verified-700 underline">Confirm now</Link>
        </div>
      )}

      {!listings?.length ? (
        <div className="mt-10 rounded-[var(--radius-card)] border border-dashed border-stone-300 p-10 text-center">
          <p className="font-display text-2xl text-ink-950">No listings yet</p>
          <p className="mx-auto mt-2 max-w-md text-ink-700">Add your first property. You can save it as a draft and finish the photos and documents later.</p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-stone-200 rounded-[var(--radius-card)] border border-stone-200 bg-white">
          {listings.map((l) => (
            <li key={l.id}>
              <Link href={`/account/listings/${l.id}`} className="flex flex-col gap-2 p-4 hover:bg-stone-100/60 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink-950">{l.title}</p>
                  <p className="text-sm text-ink-600">
                    {one(l.areas as { name: string }[] | null)?.name} · {formatNgn(l.price_ngn)}{l.price_period === "per-year" ? " a year" : ""}
                    {l.status === "live" && l.expires_at && <> · live until {new Date(l.expires_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</>}
                  </p>
                  <p className="mt-1 text-xs text-ink-600 sm:hidden">{STATUS_INFO[l.status]?.next}</p>
                </div>
                <StatusPill status={l.status} className="self-start sm:self-center" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
