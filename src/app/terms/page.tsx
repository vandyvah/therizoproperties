import Link from "next/link";
import { Container, PageHero } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/format";

export const metadata = pageMetadata({
  title: "Terms of use",
  description: "The terms for using Therizo: what we verify, what listers pay for, and how property purchases happen between buyer and seller.",
  path: "/terms",
});

const UPDATED = "2026-12-09";

export default function TermsPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms of use" intro={`Last updated ${formatDate(UPDATED)}. Draft for legal review before launch.`}>
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Terms", path: "/terms" }]} />
      </PageHero>
      <Container size="narrow" className="prose-therizo py-14 sm:py-20">
        <h2 className="mt-0!">1. About these terms</h2>
        <p>These terms apply to therizoproperties.com, run by {SITE.legalName} (&quot;Therizo&quot;). By using the site you agree to them.</p>

        <h2>2. What Therizo is, and is not</h2>
        <p><strong>Therizo is a listing platform that verifies properties before they are published.</strong> Therizo earns money in two ways only: (a) listers pay fees for verification and listing plans; and (b) Therizo sells properties it owns (&quot;Therizo Owned&quot;).</p>
        <p><strong>Property purchases and lettings happen offline, directly between buyer and seller (or landlord and tenant).</strong> Therizo is not a party to those transactions, except as the seller of Therizo Owned properties. Therizo does not collect, hold or transfer purchase money or rent, and never asks buyers to pay Therizo to view, reserve or buy a property. Buyers and renters pay Therizo nothing.</p>

        <h2>3. Verification</h2>
        <p>Verification means the checks described on <Link href="/how-we-verify">How we verify</Link> were completed on the date shown. It reduces risk but is not legal advice, a guarantee of title or a valuation. Before paying for any property, instruct your own lawyer to carry out independent searches.</p>

        <h2>4. Listers</h2>
        <ul>
          <li>You must be the title holder or hold their written mandate, and everything you submit must be true and your own (including photos).</li>
          <li>A listing is published only once it has passed verification and its plan is paid; it is hidden when the plan expires or re-verification is due.</li>
          <li>Verification fees pay for work done and are not refundable once verification has started, including when a property fails. Unused listing time is not refundable.</li>
          <li>We may suspend or remove a listing, or an account, if we believe information is false or a listing is the subject of a credible report.</li>
        </ul>

        <h2>5. Payments</h2>
        <p>Fees are shown in naira and processed by Paystack. Foreign-currency figures on the site are indicative only, at rates we set.</p>

        <h2>6. Acceptable use</h2>
        <p>Don&apos;t scrape the site, post false information, use enquiries to send spam, or try to get around verification.</p>

        <h2>7. Liability</h2>
        <p>To the extent the law allows, Therizo is not liable for losses arising from transactions between buyers and sellers, or for relying on information on the site without independent advice. Nothing in these terms limits liability that cannot be limited by law.</p>

        <h2>8. Governing law</h2>
        <p>These terms are governed by the laws of the Federal Republic of Nigeria.</p>

        <h2>9. Contact</h2>
        <p><a href={`mailto:${SITE.email}`}>{SITE.email}</a> · {SITE.phone}</p>
      </Container>
    </>
  );
}
