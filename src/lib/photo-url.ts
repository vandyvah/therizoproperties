/**
 * A photo URL at a given size, for share images, structured data and sitemaps
 * (places next/image does not reach). Unsplash sample photos are resized by
 * Unsplash; lister photos by Supabase when its image transformations are on;
 * otherwise the uploaded file (already shrunk to 1600 px) is used as it is.
 */
export function sizedPhoto(src: string, o: { w: number; h?: number; q?: number }): string {
  if (src.startsWith("https://images.unsplash.com/")) {
    const url = new URL(src);
    url.searchParams.set("auto", "format");
    url.searchParams.set("fit", "crop");
    url.searchParams.set("w", String(o.w));
    if (o.h) url.searchParams.set("h", String(o.h));
    url.searchParams.set("q", String(o.q ?? 70));
    return url.toString();
  }
  if (process.env.NEXT_PUBLIC_SUPABASE_IMAGE_TRANSFORMS === "on" && src.includes("/storage/v1/object/public/")) {
    const url = new URL(src.replace("/storage/v1/object/public/", "/storage/v1/render/image/public/"));
    url.searchParams.set("width", String(o.w));
    if (o.h) {
      url.searchParams.set("height", String(o.h));
      url.searchParams.set("resize", "cover");
    }
    url.searchParams.set("quality", String(o.q ?? 70));
    return url.toString();
  }
  return src;
}
