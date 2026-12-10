import { Container, PageHero } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { SITE, addressLine } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/format";

export const metadata = pageMetadata({
  title: "Privacy policy",
  description: "How Therizo collects, uses and protects personal data under the Nigeria Data Protection Act 2023.",
  path: "/privacy",
});

const UPDATED = "2026-12-09";

export default function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy policy" intro={`Last updated ${formatDate(UPDATED)}. Draft for legal review before launch.`}>
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Privacy", path: "/privacy" }]} />
      </PageHero>
      <Container size="narrow" className="prose-therizo py-14 sm:py-20">
        <h2 className="mt-0!">Who we are</h2>
        <p>{SITE.legalName} (&quot;Therizo&quot;, &quot;we&quot;) runs therizoproperties.com and is the data controller for the personal data described here. Our address is {addressLine()}. Contact us about privacy at <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
        <p>We follow the Nigeria Data Protection Act 2023 (NDPA) and its regulations.</p>

        <h2>What we collect and why</h2>
        <ul>
          <li><strong>Enquiries and inspection requests</strong>: your name, contact details and message, to pass to the lister and arrange viewings (your consent and our legitimate interest in running the platform).</li>
          <li><strong>Lister accounts</strong>: identity, contact and company details, agent registration numbers, title documents and payment records, to verify properties and provide the service (contract and legal obligation).</li>
          <li><strong>Sell to Therizo submissions</strong>: your details, the property&apos;s and any photos you send, to review it and make an offer (your consent). Only Therizo staff see them; your photos are never published.</li>
          <li><strong>Owner outreach</strong>: where we find a property publicly advertised for sale, we may record the contact details the owner or agent published for that sale, with the page where they were published, and write to them about listing or selling to us. We also write to building-product makers at the business addresses on their own websites. Messages may be sent automatically, within daily limits and outside night-time hours. Every message identifies Therizo, says why we are writing and lets you opt out permanently, and we stop at once when you do (legitimate interest). We never post such a property without the owner&apos;s recorded consent, and we never reuse photos from the advert.</li>
          <li><strong>Site usage</strong>: pages viewed and approximate location (country), to improve the site, using first-party analytics. We do not sell personal data.</li>
        </ul>

        <h2>Who we share it with</h2>
        <p>The lister of a property you enquire about; and service providers who process data for us under contract: hosting and database (Vercel, Supabase), email (Resend), payments (Paystack), SMS and WhatsApp messaging providers, and an AI provider (OpenAI) that writes drafts of messages and short summaries from the property details only: it never receives your email address or phone number. Some providers store data outside Nigeria; we rely on the transfer safeguards the NDPA allows.</p>

        <h2>How long we keep it</h2>
        <ul>
          <li>Enquiries, reports and other messages to us: deleted 24 months after we close them.</li>
          <li>Sell to Therizo submissions we don&apos;t take forward: deleted with their photos 24 months after you send them. If we buy the property, the records are kept as purchase records.</li>
          <li>Lister accounts and verification records: for the life of the account plus 6 years, for legal and audit purposes.</li>
          <li>Outreach records: deleted after 12 months without activity, unless they led to a listing or a purchase. Opt-outs are kept permanently, as a one-way code rather than your address, so we never contact you again.</li>
          <li>Payment records: as tax law requires.</li>
        </ul>

        <h2>Your rights</h2>
        <p>Under the NDPA you can ask to access, correct, delete or receive a copy of your data, object to or restrict processing, and withdraw consent at any time. Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> and we will respond within the time the law requires. You can also complain to the Nigeria Data Protection Commission.</p>

        <h2>Security</h2>
        <p>Title documents are kept in private storage and shown only to the lister and authorised Therizo staff through short-lived links. Access to personal data is limited by role and logged.</p>

        <h2>Cookies</h2>
        <p>We use essential cookies to run the site and remember choices such as your display currency. We do not use advertising cookies.</p>
      </Container>
    </>
  );
}
