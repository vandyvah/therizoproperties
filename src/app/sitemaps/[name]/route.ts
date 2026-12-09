import { SITEMAP_NAMES, renderUrlset, sitemapEntries, type SitemapName } from "@/lib/sitemap";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return SITEMAP_NAMES.map((n) => ({ name: `${n}.xml` }));
}

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const key = name.replace(/\.xml$/, "") as SitemapName;
  if (!SITEMAP_NAMES.includes(key)) return new Response("Not found", { status: 404 });
  return new Response(renderUrlset(await sitemapEntries(key)), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
