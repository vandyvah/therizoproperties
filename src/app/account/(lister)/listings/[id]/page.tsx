import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { ListingForm } from "@/components/account/listing-form";
import { Uploader } from "@/components/account/uploader";
import { DeleteDraftButton, RemovePhotoButton, StatusButton, SubmitButton } from "@/components/account/listing-actions";
import { StatusPill } from "@/components/account/status-pill";
import { ButtonLink } from "@/components/ui/button";
import { AREA_OPTIONS } from "@/lib/area-options";
import { requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { mediaUrl } from "@/lib/supabase/config";
import { DOC_TYPES } from "@/lib/listing-form";
import { STATUS_INFO } from "@/lib/listing-status";
import { listingPath } from "@/lib/urls";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Your listing", description: "Manage your listing.", path: "/account/listings", noindex: true });

const LOCKED_STATUSES = ["in_verification", "approved", "live", "expired"];

export default async function ListingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; saved?: string }> }) {
  const { id } = await params;
  const { created, saved } = await searchParams;
  const user = await requireUser(`/account/listings/${id}`);
  const sb = await supabaseServer();
  const { data: l } = await sb
    .from("listings")
    .select("*, areas(slug, name), listing_media(id, path, alt, position), listing_documents(id, doc_type, file_name, created_at), verifications(cycle, outcome, reason, decided_at)")
    .eq("id", id)
    .eq("lister_id", user.id)
    .maybeSingle();
  if (!l) notFound();

  const { data: fee } = await sb.from("entitlements").select("id").eq("listing_id", id).eq("kind", "verification").is("used_at", null).limit(1);
  const media = [...(l.listing_media as { id: string; path: string; alt: string; position: number }[])].sort((a, b) => a.position - b.position);
  const docs = l.listing_documents as { id: string; doc_type: keyof typeof DOC_TYPES; file_name: string }[];
  const verifs = [...(l.verifications as { cycle: number; outcome: string; reason: string | null }[])].sort((a, b) => b.cycle - a.cycle);
  const lastReason = verifs[0]?.outcome !== "approved" ? verifs[0]?.reason : null;
  const area = l.areas as { slug: string; name: string };
  const status = l.status as string;
  const editable = ["draft", "submitted", "rejected", "withdrawn", ...LOCKED_STATUSES].includes(status);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <Link href="/account" className="text-sm text-ink-600 hover:underline">← My listings</Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl text-ink-950 sm:text-4xl">{l.title}</h1>
          <StatusPill status={status} />
        </div>
        {(created || saved) && <p role="status" className="mt-4 rounded-[var(--radius-card)] bg-verified-50 p-4 text-sm text-verified-800">{created ? "Draft saved. Now add photos and documents." : "Changes saved."}</p>}

        <div className="mt-5 rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
          <p className="text-sm font-semibold text-ink-950">Next step</p>
          <p className="mt-1 text-ink-700">{STATUS_INFO[status]?.next}</p>
          {lastReason && <p className="mt-3 rounded-[9px] bg-danger-50 p-3 text-sm text-danger-700"><strong>From our verification team:</strong> {lastReason}</p>}
          <div className="mt-4 flex flex-wrap items-start gap-3">
            {status === "draft" && <SubmitButton listingId={id} />}
            {status === "rejected" && <StatusButton listingId={id} to="draft" label="Move back to draft to fix it" />}
            {status === "submitted" && !fee?.length && <ButtonLink href={`/account/listings/${id}/pay`} variant="verified">Pay verification fee</ButtonLink>}
            {status === "submitted" && fee?.length ? <p className="text-sm text-verified-800">Verification fee paid. We&apos;ll start soon.</p> : null}
            {["approved", "expired"].includes(status) && <ButtonLink href={`/account/listings/${id}/pay`} variant="verified">{status === "expired" ? "Renew listing" : "Choose a listing period"}</ButtonLink>}
            {status === "live" && (
              <>
                <ButtonLink href={listingPath({ city: l.city_slug, area: area.slug, slug: l.slug, id: l.short_id })} variant="secondary">View live page</ButtonLink>
                <ButtonLink href={`/account/listings/${id}/pay`} variant="secondary">Extend or feature</ButtonLink>
              </>
            )}
            {!["withdrawn", "sold", "draft"].includes(status) && <StatusButton listingId={id} to="withdrawn" label="Withdraw" variant="ghost" />}
            {status === "withdrawn" && <StatusButton listingId={id} to="draft" label="Move back to draft" />}
            {status === "draft" && <DeleteDraftButton listingId={id} />}
          </div>
        </div>
      </div>

      <section aria-labelledby="photos">
        <h2 id="photos" className="font-display text-2xl text-ink-950">Photos</h2>
        <p className="mt-1 text-sm text-ink-700">At least 3 of your own photos (JPEG, PNG or WebP, up to 10 MB). Never use photos from other sites. Our inspector adds their own during verification.</p>
        {media.length > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {media.map((m) => (
              <li key={m.id} className="relative aspect-[4/3] overflow-hidden rounded-[9px] bg-stone-100">
                <Image src={mediaUrl(m.path)} alt={m.alt || "Listing photo"} fill sizes="200px" className="object-cover" unoptimized />
                {["draft", "submitted", "rejected"].includes(status) && <RemovePhotoButton listingId={id} mediaId={m.id} />}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4"><Uploader listingId={id} kind="media" /></div>
      </section>

      <section aria-labelledby="docs">
        <h2 id="docs" className="font-display text-2xl text-ink-950">Documents</h2>
        <p className="mt-1 text-sm text-ink-700">Private: only you and our verification team can open them. We need the title document and your ID; agents also need the owner&apos;s written mandate.</p>
        {docs.length > 0 && (
          <ul className="mt-4 flex flex-col gap-2">
            {docs.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-[9px] border border-stone-200 bg-white px-3 py-2 text-sm">
                <FileText className="size-4 text-ink-600" aria-hidden />
                <span className="font-semibold text-ink-900">{DOC_TYPES[d.doc_type] ?? d.doc_type}</span>
                <span className="truncate text-ink-600">{d.file_name}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4"><Uploader listingId={id} kind="document" /></div>
      </section>

      {editable && (
        <section aria-labelledby="details">
          <h2 id="details" className="mb-6 font-display text-2xl text-ink-950">Details</h2>
          <ListingForm
            areas={AREA_OPTIONS}
            locked={LOCKED_STATUSES.includes(status)}
            values={{ ...l, area_slug: area.slug, features: l.features as string[] }}
          />
        </section>
      )}
    </div>
  );
}
