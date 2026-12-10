import type { NextConfig } from "next";
import { REDIRECTS } from "./src/lib/redirects";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Tailwind output is small (~11 KB gzipped): inlining removes the render-blocking
    // stylesheet request for first-time visitors, who are most of our search traffic.
    inlineCss: true,
    // Sell to Therizo takes up to 8 photos. The form shrinks them in the browser (about
    // 300 KB each), so this limit only matters for browsers without JavaScript.
    serverActions: { bodySizeLimit: "25mb" },
  },
  images: {
    // Sample photography is Unsplash-licence, hotlinked as Unsplash asks, and resized by
    // Unsplash's CDN through this loader. Lister uploads (Phase 2) come from Supabase Storage.
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
  async redirects() {
    return REDIRECTS;
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
