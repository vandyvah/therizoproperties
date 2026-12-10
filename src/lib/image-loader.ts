"use client";

/**
 * Global next/image loader. Unsplash (sample photos) is resized by its own
 * imgix CDN, so Vercel image optimisation isn't billed for it. Lister photos in
 * Supabase Storage are resized by Supabase's image transformation endpoint when
 * NEXT_PUBLIC_SUPABASE_IMAGE_TRANSFORMS=on (a paid Supabase feature); otherwise
 * they are served as uploaded (the uploader already shrinks them in the browser).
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
  if (process.env.NEXT_PUBLIC_SUPABASE_IMAGE_TRANSFORMS === "on" && src.includes("/storage/v1/object/public/")) {
    const url = new URL(src.replace("/storage/v1/object/public/", "/storage/v1/render/image/public/"));
    url.searchParams.set("width", String(width));
    url.searchParams.set("quality", String(quality ?? 60));
    url.searchParams.set("resize", "contain");
    return url.toString();
  }
  return src;
}
