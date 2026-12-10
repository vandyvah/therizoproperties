"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { registerDealFile } from "@/app/command-center/deal-actions";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Field, Select } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";

export const DEAL_FILE_KINDS = {
  title: "Title document",
  survey: "Survey plan",
  contract: "Contract or offer letter",
  receipt: "Receipt",
  inspection: "Inspection report",
  photo: "Photo (taken by Therizo)",
  other: "Other",
} as const;

const safeName = (n: string) => n.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "").slice(-60) || "file";

/** Staff upload deal files straight to the private bucket (storage policy: staff only). */
export function DealUploader({ dealId }: { dealId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<keyof typeof DEAL_FILE_KINDS>("title");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();

  const onFiles = (files: FileList | null) => {
    if (!files?.length) return;
    setMessage(null);
    start(async () => {
      const sb = supabaseBrowser();
      let done = 0;
      for (const file of Array.from(files)) {
        if (file.size > 20 * 1024 * 1024) { setMessage(`${file.name} is larger than 20 MB.`); continue; }
        const path = `${dealId}/${kind}-${crypto.randomUUID().slice(0, 8)}-${safeName(file.name)}`;
        const { error } = await sb.storage.from("acquisition-files").upload(path, file, { contentType: file.type, upsert: false });
        if (error) { setMessage(`${file.name} didn't upload: ${error.message}`); continue; }
        if ((await registerDealFile(dealId, path, file.name, kind)).ok) done++;
      }
      if (input.current) input.current.value = "";
      if (done) router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <Field label="File type" htmlFor="deal-file-kind" className="sm:w-64">
        <Select id="deal-file-kind" value={kind} onChange={(e) => setKind(e.target.value as keyof typeof DEAL_FILE_KINDS)}>
          {Object.entries(DEAL_FILE_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </Field>
      <label className={buttonClass("secondary", "md", busy ? "opacity-60" : "cursor-pointer")}>
        <Upload className="size-4" aria-hidden />
        {busy ? "Uploading…" : "Upload files"}
        <input ref={input} type="file" className="sr-only" accept="application/pdf,image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(e) => onFiles(e.target.files)} />
      </label>
      {message && <p role="alert" className="text-sm text-danger-700">{message}</p>}
    </div>
  );
}
