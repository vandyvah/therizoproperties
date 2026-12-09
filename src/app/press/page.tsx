import { Container, PageHero } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Press",
  description: "Facts, boilerplate and press contact for Therizo, Nigeria's verified-only property platform.",
  path: "/press",
  image: "/og/og-press.jpg",
});

export default function PressPage() {
  return (
    <>
      <PageHero eyebrow="Press" title="Press and media">
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Press", path: "/press" }]} />
      </PageHero>
      <Container size="narrow" className="prose-therizo py-14 sm:py-20">
        <h2 className="mt-0!">About Therizo (boilerplate)</h2>
        <p>{SITE.description} Therizo is run by {SITE.legalName}, headquartered in Abuja.</p>
        <h2>Key facts</h2>
        <ul>
          <li>Every listing passes six checks before publication: title document, land registry search, survey plan, lister identity, physical inspection, and encumbrance and dispute check.</li>
          <li>Listings are re-verified every six months.</li>
          <li>Revenue comes from lister verification and listing plans, and from properties Therizo owns and sells. Buyers pay nothing.</li>
          <li>Coverage: Abuja now; Lagos and Port Harcourt next.</li>
        </ul>
        <h2>Press contact</h2>
        <p><a href="mailto:press@therizoproperties.com">press@therizoproperties.com</a> · {SITE.phone}</p>
      </Container>
    </>
  );
}
