import { Mail, MapPin, Phone } from "lucide-react";
import { Container, PageHero } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ContactForm } from "@/components/forms/simple-forms";
import { WhatsAppIcon } from "@/components/icons";
import { SITE, addressLine, whatsappLink } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact Therizo",
  description: `Contact Therizo in Abuja: ${SITE.phone}, ${SITE.email}, WhatsApp, or visit ${addressLine()}.`,
  path: "/contact",
  image: "/og/og-contact.jpg",
});

const TOPICS = ["buying", "listing", "selling-to-therizo", "verification", "press", "other"];

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  // Address only: a name search shows other firms nearby. Swap for the Google Business Profile embed at cutover.
  const mapQuery = encodeURIComponent(addressLine());
  return (
    <>
      <PageHero eyebrow="Contact" title="Talk to a person." intro="We reply within one working day. For anything about a specific listing, use the enquiry form on that listing so it reaches the lister.">
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }]} />
      </PageHero>
      <Container className="grid gap-14 py-16 sm:py-20 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-8">
          {/* NAP: identical to the Google Business Profile and the site footer. */}
          <address className="space-y-5 not-italic">
            <p className="flex gap-4"><MapPin className="mt-0.5 size-5 shrink-0 text-verified-700" aria-hidden /><span><strong className="block text-ink-950">{SITE.legalName}</strong><span className="text-ink-700">{addressLine()}</span></span></p>
            <p className="flex gap-4"><Phone className="mt-0.5 size-5 shrink-0 text-verified-700" aria-hidden /><a href={`tel:${SITE.phoneE164}`} className="font-medium text-ink-950 hover:underline">{SITE.phone}</a></p>
            <p className="flex gap-4"><Mail className="mt-0.5 size-5 shrink-0 text-verified-700" aria-hidden /><a href={`mailto:${SITE.email}`} className="font-medium text-ink-950 hover:underline">{SITE.email}</a></p>
            <p className="flex gap-4"><WhatsAppIcon className="mt-0.5 size-5 shrink-0 text-verified-700" /><a href={whatsappLink("Hello Therizo")} target="_blank" rel="noopener noreferrer" className="font-medium text-ink-950 hover:underline">WhatsApp {SITE.phone}</a></p>
          </address>
          <div className="aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] ring-1 ring-stone-200">
            <iframe title="Map showing the Therizo office in Kubwa, Abuja" src={`https://www.google.com/maps?q=${mapQuery}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-full w-full border-0" />
          </div>
        </div>
        <div className="rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)] ring-1 ring-stone-200 sm:p-10">
          <h2 className="mb-6 font-display text-3xl text-ink-950">Send us a message</h2>
          <ContactForm defaultTopic={topic && TOPICS.includes(topic) ? topic : "buying"} />
        </div>
      </Container>
    </>
  );
}
