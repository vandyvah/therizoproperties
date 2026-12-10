"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { SELL_PHOTOS } from "@/lib/forms";

const MAX_EDGE = 1600;

/** Shrinks a photo to at most 1600 px on its longest side, as a ~300 KB JPEG. */
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 600_000 && file.type === "image/jpeg") return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file; // the server still checks every file
  }
}

/**
 * Optional seller photos. The files stay in a normal file input (so the form still works
 * without JavaScript); with JavaScript they are shrunk first and previewed.
 */
export function PhotoPicker({ name = "photos", error }: { name?: string; error?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<{ url: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string>();

  const apply = (files: File[]) => {
    const dt = new DataTransfer();
    files.forEach((f) => dt.items.add(f));
    if (input.current) input.current.files = dt.files;
    previews.forEach((p) => URL.revokeObjectURL(p.url));
    setPreviews(files.map((f) => ({ url: URL.createObjectURL(f), name: f.name })));
  };

  const onChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/"));
    setNote(picked.length > SELL_PHOTOS.max ? `Only the first ${SELL_PHOTOS.max} photos are kept.` : undefined);
    setBusy(true);
    const small = await Promise.all(picked.slice(0, SELL_PHOTOS.max).map(shrink));
    setBusy(false);
    apply(small);
  };

  const remove = (i: number) => {
    const files = Array.from(input.current?.files ?? []).filter((_, j) => j !== i);
    apply(files);
  };

  return (
    <div>
      <label className="flex cursor-pointer items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-sm font-medium text-ink-800 hover:border-brass-500 focus-within:ring-2 focus-within:ring-brass-500">
        <ImagePlus className="size-5 text-brass-700" aria-hidden />
        <span>{busy ? "Preparing photos…" : previews.length ? "Choose different photos" : `Add up to ${SELL_PHOTOS.max} photos`}</span>
        <input ref={input} type="file" name={name} accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={onChange} aria-invalid={!!error} />
      </label>
      {previews.length > 0 && (
        <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6" aria-label="Photos to send">
          {previews.map((p, i) => (
            <li key={p.url} className="relative aspect-square overflow-hidden rounded-lg bg-stone-100">
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file the person picked */}
              <img src={p.url} alt={`Photo ${i + 1}: ${p.name}`} className="size-full object-cover" />
              <button type="button" onClick={() => remove(i)} className="absolute right-1 top-1 rounded-full bg-ink-950/80 p-1 text-paper hover:bg-ink-950" aria-label={`Remove photo ${i + 1}`}>
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="mt-2 text-xs text-ink-600">{note}</p>}
      {error && <p className="mt-2 text-xs font-medium text-danger-700">{error}</p>}
    </div>
  );
}
