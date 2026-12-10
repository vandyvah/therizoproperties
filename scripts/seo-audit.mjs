#!/usr/bin/env node
/**
 * SEO audit of a running build: reads the sitemap index, then checks every page it lists.
 *
 *   node scripts/seo-audit.mjs http://localhost:3100          (local `next start`)
 *   node scripts/seo-audit.mjs https://<preview>.vercel.app   (a Vercel preview)
 *
 * Per page: HTTP 200, <html lang>, one <h1>, a title and meta description of sensible
 * length, a canonical pointing at the page itself, no noindex (sitemap pages must be
 * indexable), an Open Graph image, alt text on every image, and JSON-LD that parses
 * and names a schema.org type. Exit code 1 if any page has an error.
 */
const base = (process.argv[2] ?? "http://localhost:3100").replace(/\/$/, "");
const errors = [];
const warnings = [];
const err = (url, msg) => errors.push(`${url}  ${msg}`);
const warn = (url, msg) => warnings.push(`${url}  ${msg}`);

const local = (u) => {
  const x = new URL(u);
  return `${base}${x.pathname}${x.search}`;
};
const text = async (u) => {
  const r = await fetch(u, { redirect: "manual", headers: { "User-Agent": "TherizoSEOAudit/1.0" } });
  return { status: r.status, body: await r.text(), headers: r.headers };
};
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`, "i"))?.[1];
const metaContent = (html, key, val) => {
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) if (attr(m[0], key)?.toLowerCase() === val) return attr(m[0], "content");
  return undefined;
};
const decode = (s) => s?.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

async function auditPage(url) {
  const { status, body: html } = await text(local(url));
  if (status !== 200) return err(url, `HTTP ${status}`);
  if (!/<html[^>]*\blang="[a-z]{2}/i.test(html)) err(url, "no <html lang>");

  const title = decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim());
  if (!title) err(url, "no <title>");
  else if (title.length < 15) warn(url, `short title (${title.length}): ${title}`);
  else if (title.length > 70) warn(url, `long title (${title.length}), may be cut: ${title}`);

  const desc = decode(metaContent(html, "name", "description"));
  if (!desc) err(url, "no meta description");
  else if (desc.length < 50 || desc.length > 170) warn(url, `meta description is ${desc.length} characters`);

  const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).find((t) => attr(t, "rel") === "canonical");
  const canonical = canonicalTag && attr(canonicalTag, "href");
  if (!canonical) err(url, "no canonical");
  else if (!/^https:\/\//.test(canonical) && !base.startsWith("http://localhost")) err(url, `canonical not absolute https: ${canonical}`);
  else if (new URL(canonical).pathname !== new URL(url).pathname) err(url, `canonical points elsewhere: ${canonical}`);

  const robots = metaContent(html, "name", "robots");
  if (robots && /noindex/i.test(robots)) err(url, "listed in the sitemap but noindex");
  if (!metaContent(html, "property", "og:image")) err(url, "no og:image");

  const h1s = (html.match(/<h1\b/gi) ?? []).length;
  if (h1s !== 1) err(url, `${h1s} <h1> elements`);

  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt="/i.test(m[0])) err(url, `image without alt: ${(attr(m[0], "src") ?? "").slice(0, 80)}`);
  }

  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  if (!blocks.length) warn(url, "no JSON-LD");
  for (const b of blocks) {
    let data;
    try {
      data = JSON.parse(b);
    } catch (e) {
      err(url, `JSON-LD does not parse: ${e.message}`);
      continue;
    }
    for (const item of Array.isArray(data) ? data : [data]) {
      if (item["@context"] !== "https://schema.org") err(url, `JSON-LD without schema.org @context (${item["@type"]})`);
      if (!item["@type"]) err(url, "JSON-LD without @type");
    }
  }
}

async function main() {
  const index = await text(`${base}/sitemap.xml`);
  if (index.status !== 200) throw new Error(`sitemap.xml returned ${index.status}`);
  const pages = [];
  for (const sm of locs(index.body)) {
    const r = await text(local(sm));
    if (r.status !== 200) err(sm, `sitemap returned ${r.status}`);
    else pages.push(...locs(r.body).filter((u) => !/\.(jpg|jpeg|png|webp)(\?|$)/i.test(u) && !u.includes("images.unsplash.com")));
  }
  const unique = [...new Set(pages)];
  const robots = await text(`${base}/robots.txt`);
  if (robots.status !== 200 || !/Sitemap:/i.test(robots.body)) err("/robots.txt", "missing or without a Sitemap line");
  const llms = await text(`${base}/llms.txt`);
  if (llms.status !== 200 || !llms.body.startsWith("# ")) err("/llms.txt", "missing or not in llms.txt format");

  // A few at a time, so a local server is not overwhelmed.
  for (let i = 0; i < unique.length; i += 6) await Promise.all(unique.slice(i, i + 6).map((u) => auditPage(u).catch((e) => err(u, e.message))));

  console.log(`Audited ${unique.length} pages from ${base}`);
  if (warnings.length) console.log(`\nWarnings (${warnings.length}):\n  ${warnings.join("\n  ")}`);
  if (errors.length) console.log(`\nErrors (${errors.length}):\n  ${errors.join("\n  ")}`);
  else console.log("\nNo errors.");
  process.exit(errors.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
