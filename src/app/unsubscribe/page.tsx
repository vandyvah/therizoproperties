import { Container, PageHero } from "@/components/ui/layout";
import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Unsubscribe", description: "Stop emails from Therizo.", path: "/unsubscribe", noindex: true });

export default function UnsubscribePage() {
  return (
    <>
      <PageHero title="Unsubscribe" intro="One-click unsubscribe links in our emails arrive with accounts and alerts. Until then, email us and we'll remove you straight away, permanently." />
      <Container size="narrow" className="py-14">
        <p className="text-lg text-ink-800">Email <a className="font-semibold text-verified-700 underline underline-offset-4" href={`mailto:${SITE.email}?subject=Unsubscribe`}>{SITE.email}</a> with the subject &quot;Unsubscribe&quot;.</p>
      </Container>
    </>
  );
}
