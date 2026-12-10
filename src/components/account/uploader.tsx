"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { registerUpload } from "@/app/account/actions";
import { registerStaffPhoto } from "@/app/command-center/actions";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Field, Select } from "@/components/ui/form";
import { DOC_TYPES } from "@/lib/listing-form";
import { buttonClass } from "@/components/ui/button";
import { shrink } from "@/lib/shrink-image";

const safeName = (n: string) => n.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "").slice(-60) || "file";

/**
 * Uploads straight from the browser to Supabase Storage (the storage policies only
 * allow paths under the lister's own listing), then records the file on the server.
 */
export function Uploader({ listingId, kind, staff = false }: { listingId: string; kind: "media" | "document"; staff?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [docType, setDocType] = useState<string>("title");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const bucket = kind === "media" ? "listing-media" : "listing-documents";
  const accept = kind === "media" ? "image/jpeg,image/png,image/webp" : "application/pdf,image/jpeg,image/png";
  const maxMb = kind === "media" ? 10 : 15;

  const onFiles = (files: FileList | null) => {
    if (!files?.length) return;
    setMessage(null);
    start(async () => {
      const sb = supabaseBrowser();
      let done = 0;
      for (const picked of Array.from(files)) {
        // Photos are shrunk to 1600 px (~300 KB) before upload; documents are uploaded as they are.
        const file = kind === "media" ? await shrink(picked) : picked;
        if (file.size > maxMb * 1024 * 1024) { setMessage(`${file.name} is larger than ${maxMb} MB.`); continue; }
        const path = `${listingId}/${kind === "document" ? `${docType}-` : ""}${crypto.randomUUID().slice(0, 8)}-${safeName(file.name)}`;
        const { error } = await sb.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
        if (error) { setMessage(`${file.name} didn't upload. Please try again.`); continue; }
        const r = staff && kind === "media"
          ? await registerStaffPhoto(listingId, path)
          : await registerUpload({ listingId, kind, path, fileName: file.name, docType: kind === "document" ? docType : undefined });
        if (r.ok) done++;
      }
      if (input.current) input.current.value = "";
      if (done) router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      {kind === "document" && (
        <Field label="Document" htmlFor={`doc-type-${listingId}`} className="sm:w-80">
          <Select id={`doc-type-${listingId}`} value={docType} onChange={(e) => setDocType(e.target.value)}>
            {Object.entries(DOC_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
      )}
      <label className={buttonClass("secondary", "md", busy ? "opacity-60" : "cursor-pointer")}>
        <Upload className="size-4" aria-hidden />
        {busy ? "Uploading…" : kind === "media" ? (staff ? "Add inspection photos" : "Add photos") : "Upload document"}
        <input ref={input} type="file" className="sr-only" accept={accept} multiple={kind === "media"} disabled={busy} onChange={(e) => onFiles(e.target.files)} />
      </label>
      {message && <p role="alert" className="text-sm text-danger-700">{message}</p>}
    </div>
  );
}
