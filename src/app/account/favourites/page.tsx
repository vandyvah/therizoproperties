import { Container, PageHero } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Saved properties", description: "Your saved Therizo properties.", path: "/account/favourites", noindex: true });

export default function FavouritesPage() {
  return (
    <>
      <PageHero title="Saved properties" intro="Saving favourites needs an account. Buyer and lister accounts arrive in the next release." />
      <Container className="py-14" size="narrow"><ButtonLink href="/properties">Browse verified properties</ButtonLink></Container>
    </>
  );
}
