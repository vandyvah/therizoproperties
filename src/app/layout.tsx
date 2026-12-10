import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import { SAMPLE_RATES } from "@/lib/currency";
import { organizationSchema, websiteSchema } from "@/lib/seo";
import { CurrencyProvider } from "@/components/currency";
import { SiteHeader } from "@/components/layout/header";
import { SiteFooter } from "@/components/layout/footer";
import { usingSampleListings } from "@/lib/listings";
import { JsonLd } from "@/components/seo/json-ld";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument-serif", display: "swap" });
const sans = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Therizo · Verified properties in Abuja, Lagos and Port Harcourt", template: "%s · Therizo" },
  description: SITE.description,
  applicationName: SITE.alternateName,
  authors: [{ name: SITE.legalName, url: SITE.url }],
  verification: { google: SITE.googleSiteVerification },
  icons: { icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon.png", type: "image/png", sizes: "512x512" }], apple: "/apple-touch-icon.png" },
  manifest: "/site.webmanifest",
  openGraph: { siteName: SITE.alternateName, locale: "en_NG", type: "website", images: [{ url: "/og/og-default.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", site: "@TherizoProperty" },
  other: { "geo.region": "NG-FC", "geo.placename": "Abuja" },
};

export const viewport: Viewport = {
  themeColor: "#0a1622",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={`${display.variable} ${sans.variable}`}>
      <body>
        <JsonLd data={[organizationSchema(), websiteSchema()]} />
        <CurrencyProvider rates={SAMPLE_RATES}>
          {usingSampleListings() && (
            <div className="bg-ink-950 px-4 py-2 text-center text-xs font-medium text-ink-200">
              Preview build · every listing shown is <strong className="text-paper">sample data</strong> for design review.
            </div>
          )}
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </CurrencyProvider>
      </body>
    </html>
  );
}
