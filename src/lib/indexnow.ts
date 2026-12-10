/**
 * IndexNow: tells Bing, Yandex, Seznam, Naver and others (and, through them,
 * several AI answer engines) that pages changed, so new and removed listings are
 * re-crawled in minutes instead of days. Google does not use IndexNow; it reads
 * the sitemap.
 *
 * The key is public by design (it is served at /indexnow-key.txt), so it lives in
 * an env var only to keep it stable across deployments.
 */
import { SITE } from "./site";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const INDEXNOW_KEY_PATH = "/indexnow-key.txt";

/** 8–128 characters of a-z, A-Z, 0-9 and dashes, as the protocol requires. */
export const validIndexNowKey = (key: string | undefined): key is string => !!key && /^[A-Za-z0-9-]{8,128}$/.test(key);

export function indexNowKey(): string | undefined {
  const key = process.env.INDEXNOW_KEY?.trim();
  return validIndexNowKey(key) ? key : undefined;
}

/** Only the real site pings IndexNow: never previews, never localhost. */
export function indexNowEnabled(): boolean {
  return Boolean(indexNowKey()) && process.env.VERCEL_ENV === "production" && SITE.url.startsWith("https://");
}

/** The request body for a batch of URLs on this site (deduplicated, other hosts dropped, at most 10,000). */
export function indexNowPayload(urls: string[], key: string, siteUrl = SITE.url) {
  const host = new URL(siteUrl).host;
  const urlList = [...new Set(urls)].filter((u) => {
    try {
      return new URL(u).host === host;
    } catch {
      return false;
    }
  }).slice(0, 10_000);
  return { host, key, keyLocation: `${siteUrl}${INDEXNOW_KEY_PATH}`, urlList };
}

/** Best effort: a failed ping is logged and never breaks the action that triggered it. */
export async function pingIndexNow(urls: string[]): Promise<{ sent: number; status?: number }> {
  const key = indexNowKey();
  if (!key || !indexNowEnabled() || !urls.length) return { sent: 0 };
  const body = indexNowPayload(urls, key);
  if (!body.urlList.length) return { sent: 0 };
  try {
    const res = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok && res.status !== 202) console.error("[indexnow] rejected", res.status);
    return { sent: body.urlList.length, status: res.status };
  } catch (e) {
    console.error("[indexnow] failed", e);
    return { sent: 0 };
  }
}
