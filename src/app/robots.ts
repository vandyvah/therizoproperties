import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { AI_CRAWLERS, AI_CRAWLERS_ALLOWED } from "@/lib/crawlers";

const PRIVATE = ["/command-center", "/account", "/api/", "/consent/", "/design"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      ...AI_CRAWLERS.map((ua) => (AI_CRAWLERS_ALLOWED ? { userAgent: ua, allow: "/", disallow: PRIVATE } : { userAgent: ua, disallow: "/" })),
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
