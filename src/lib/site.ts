/**
 * Single source of truth for who Therizo is. Every page, schema block, llms.txt
 * and footer reads from here so name, address and phone (NAP) never drift.
 * Keep identical to the Google Business Profile.
 */
export const SITE = {
  name: "Therizo",
  legalName: "Therizo Property Development Ltd",
  /** Corporate Affairs Commission registration (owner, 2026-12-10). */
  rcNumber: "9201328",
  incorporated: "2026-01-12",
  /** Leadership, as confirmed by the owner on 2026-12-10. */
  founder: { name: "Viktor Uzoukwu", role: "President & Founder" },
  ceo: { name: "Adebayo Solomon Aroyehun", role: "Chief Executive Officer" },
  alternateName: "Therizo Properties",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://therizoproperties.com").replace(/\/$/, ""),
  tagline: "Every property on Therizo is verified before you see it.",
  description:
    "Therizo is Nigeria's verified-only property platform. Every listing is title-checked, inspected and matched to its lister before it goes live, starting in Abuja, then Lagos and Port Harcourt.",
  phone: "+234 803 483 0087",
  phoneE164: "+2348034830087",
  whatsapp: "2348034830087",
  email: "hello@therizoproperties.com",
  address: {
    street: "Suite C1, Plot 759, Kubwa Extension, F15",
    locality: "Abuja",
    region: "FCT",
    country: "NG",
    countryName: "Nigeria",
  },
  launchCity: "abuja",
  sameAs: [
    "https://x.com/TherizoProperty",
    "https://www.facebook.com/therizoproperties",
    "https://www.linkedin.com/company/therizoproperties",
    "https://www.youtube.com/@therizoproperty",
  ],
  googleSiteVerification: "YVy_0GLIIKL6Bj-2-vGJvum19BiWgCkwoYwoBgNRnz4",
} as const;

export const addressLine = () =>
  `${SITE.address.street}, ${SITE.address.locality}, ${SITE.address.region}, ${SITE.address.countryName}`;

export const whatsappLink = (text?: string) =>
  `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const absoluteUrl = (path = "/") => `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;

/** Top navigation: at most five items (design rule). */
export const MAIN_NAV = [
  { href: "/properties", label: "Properties" },
  { href: "/how-we-verify", label: "How We Verify" },
  { href: "/sell-to-therizo", label: "Sell to Therizo" },
  { href: "/list-your-property", label: "List Your Property" },
  { href: "/guides", label: "Guides" },
] as const;
