import { Container, PageHero } from "@/components/ui/layout";
import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import { decodeContact, maskContact, verifyUnsubscribe } from "@/lib/outreach";
import { unsubscribeSecret } from "@/lib/suppression";
import { UnsubscribeForms } from "./unsubscribe-forms";

export const metadata = pageMetadata({ title: "Unsubscribe", description: "Stop all messages from Therizo.", path: "/unsubscribe", noindex: true });

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ c?: string; s?: string }> }) {
  const { c = "", s = "" } = await searchParams;
  const contact = decodeContact(c);
  const signed = Boolean(contact && verifyUnsubscribe(contact, s, unsubscribeSecret()));
  return (
    <>
      <PageHero title="Unsubscribe" intro="Stop all emails, SMS and WhatsApp messages from Therizo. It takes effect immediately and it is permanent." />
      <Container size="narrow" className="py-14">
        <UnsubscribeForms signed={signed ? { c, s, masked: maskContact(contact) } : null} />
        <p className="mt-10 text-sm text-ink-700">
          You can also email <a className="font-semibold text-verified-700 underline underline-offset-4" href={`mailto:${SITE.email}?subject=Unsubscribe`}>{SITE.email}</a> with
          the subject &quot;Unsubscribe&quot;, or reply STOP to any SMS or WhatsApp message from us. To ask what we hold about you, or to have it deleted, see our <a className="underline underline-offset-4" href="/privacy">privacy notice</a>.
        </p>
      </Container>
    </>
  );
}
