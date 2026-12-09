"use client";

/**
 * Global next/image loader. Unsplash (sample photos) is resized by its own
 * imgix CDN, so Vercel image optimisation isn't billed for it. Supabase
 * Storage images (Phase 2) will use Supabase's render endpoint here.
 */
export default function loader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  if (src.startsWith("https://images.unsplash.com/")) {
    const url = new URL(src);
    url.searchParams.set("auto", "format");
    url.searchParams.set("fit", "crop");
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", String(quality ?? 60));
    return url.toString();
  }
  return src;
}
