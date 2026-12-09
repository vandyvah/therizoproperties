"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteDraft, removeMedia, setListingStatus, submitForVerification } from "@/app/account/actions";
import { Button } from "@/components/ui/button";

export function SubmitButton({ listingId }: { listingId: string }) {
  const [msg, setMsg] = useState<{ ok: boolean; text?: string } | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  return (
    <div className="flex flex-col gap-2">
      <Button variant="verified" disabled={busy} onClick={() => start(async () => {
        const r = await submitForVerification(listingId);
        setMsg({ ok: r.ok, text: r.message });
        if (r.ok) router.refresh();
      })}>{busy ? "Submitting…" : "Submit for verification"}</Button>
      {msg?.text && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-sm text-verified-800" : "text-sm text-danger-700"}>{msg.text}</p>}
    </div>
  );
}

export function StatusButton({ listingId, to, label, variant = "secondary" }: { listingId: string; to: "withdrawn" | "draft"; label: string; variant?: "secondary" | "ghost" }) {
  const [busy, start] = useTransition();
  const router = useRouter();
  return <Button variant={variant} size="sm" disabled={busy} onClick={() => start(async () => { await setListingStatus(listingId, to); router.refresh(); })}>{label}</Button>;
}

export function DeleteDraftButton({ listingId }: { listingId: string }) {
  const [busy, start] = useTransition();
  return (
    <Button variant="ghost" size="sm" className="text-danger-700" disabled={busy}
      onClick={() => { if (confirm("Delete this draft? This can't be undone.")) start(() => deleteDraft(listingId)); }}>
      Delete draft
    </Button>
  );
}

export function RemovePhotoButton({ listingId, mediaId }: { listingId: string; mediaId: string }) {
  const [busy, start] = useTransition();
  const router = useRouter();
  return (
    <button type="button" disabled={busy} onClick={() => start(async () => { await removeMedia(listingId, mediaId); router.refresh(); })}
      className="absolute right-1.5 top-1.5 rounded-full bg-ink-950/80 px-2 py-0.5 text-xs font-semibold text-white hover:bg-ink-950">
      {busy ? "…" : "Remove"}
    </button>
  );
}
