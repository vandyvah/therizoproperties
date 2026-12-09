/**
 * 301 map from the old Vite site to the new URLs (plan §4).
 * Consumed by next.config.ts and covered by redirects.test.ts.
 * Old /properties/:id URLs are handled in the /properties/[city] route,
 * because they share a path shape with city pages.
 */
export interface RedirectRule {
  source: string;
  destination: string;
  statusCode: 301;
}

/** Old programmatic /invest/:area/:strategy pages → area pages. */
export const OLD_INVEST_AREAS: Record<string, { city: string; area: string }> = {
  lekki: { city: "lagos", area: "lekki-phase-1" },
  ikoyi: { city: "lagos", area: "ikoyi" },
  "victoria-island": { city: "lagos", area: "victoria-island" },
  ajah: { city: "lagos", area: "ajah" },
  maitama: { city: "abuja", area: "maitama" },
  asokoro: { city: "abuja", area: "asokoro" },
  katampe: { city: "abuja", area: "katampe-extension" },
  "wuse-2": { city: "abuja", area: "wuse-2" },
  "gra-phase-2": { city: "port-harcourt", area: "gra-phase-2" },
};

const r = (source: string, destination: string): RedirectRule => ({ source, destination, statusCode: 301 });

export const REDIRECTS: RedirectRule[] = [
  r("/our-standard", "/how-we-verify"),
  r("/team", "/about#team"),
  r("/locations/abuja", "/properties/abuja"),
  r("/locations/lagos", "/properties/lagos"),
  r("/locations/port-harcourt", "/properties/port-harcourt"),
  r("/invest", "/areas"),
  ...Object.entries(OLD_INVEST_AREAS).map(([old, { city, area }]) =>
    r(`/invest/${old}/:strategy`, `/properties/${city}/${area}`),
  ),
  r("/invest/:area/:strategy", "/areas"),
  r("/submit-property", "/list-your-property"),
  r("/abuja-starter-kit", "/guides/abuja-diaspora-starter-kit"),
  r("/calculator", "/tools/roi-calculator"),
  r("/calculator/advanced", "/tools/roi-calculator"),
  r("/blog", "/guides"),
  r("/blog/cluster/:slug", "/guides"),
  r("/blog/:slug", "/guides"), // the old blog had no published posts
  r("/saved", "/account/favourites"),
  r("/dashboard", "/command-center"),
  r("/dashboard/:path*", "/command-center"),
  r("/admin", "/command-center"),
  r("/owner-brief", "/command-center"),
  r("/vault", "/command-center"),
];

/** Old internal pages that are gone for good: answered with 410 by the proxy. */
export const GONE_PATHS = ["/style-guide", "/seo-health", "/status"];
