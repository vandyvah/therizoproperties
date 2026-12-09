import { ArrowRight } from "lucide-react";
import { Container, PageHero, Section } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { OwnedBadge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ListingGrid } from "@/components/listing/listing-card";
import { getTherizoOwned } from "@/lib/listings";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Therizo Owned: renovated, verified homes sold by Therizo",
  description: "Homes Therizo bought, renovated and re-verified, sold directly with the renovation record attached.",
  path: "/therizo-owned",
});

export default async function TherizoOwnedPage() {
  const owned = await getTherizoOwned();
  return (
    <>
      <PageHero
        eyebrow="Therizo Owned"
        title="Homes we bought, renovated and stand behind."
        intro="These properties came to us through Sell to Therizo. We bought them, fixed what needed fixing, re-verified the title after purchase and now sell them directly."
      >
        <div className="mt-6"><OwnedBadge /></div>
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Therizo Owned", path: "/therizo-owned" }]} />
      </PageHero>
      <Section>
        <Container>
          {owned.length ? <ListingGrid listings={owned} priorityFirst={3} /> : <p className="text-ink-600">No Therizo Owned homes are on the market right now.</p>}
          <div className="mt-16 grid gap-8 rounded-[var(--radius-card)] bg-ink-950 p-8 text-paper sm:p-12 md:grid-cols-[1.5fr_1fr] md:items-center">
            <div>
              <h2 className="t-display-sm">What&apos;s different about a Therizo Owned home?</h2>
              <ul className="mt-5 space-y-2 text-ink-200">
                <li>We are the seller, so you deal with us directly.</li>
                <li>The title was verified when we bought and again before listing.</li>
                <li>The renovation scope, contractors and receipts are available to serious buyers.</li>
              </ul>
            </div>
            <ButtonLink href="/sell-to-therizo" variant="inverse" className="md:justify-self-end">Sell your property to us <ArrowRight className="size-4" aria-hidden /></ButtonLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
