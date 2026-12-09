import { Container } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Container size="narrow" className="py-24 text-center sm:py-32">
      <p className="t-eyebrow text-verified-700">404</p>
      <h1 className="t-display-lg mt-4 text-ink-950">We couldn&apos;t find that page.</h1>
      <p className="t-lead mx-auto mt-5 max-w-md text-ink-600">The listing may have sold, expired or moved. Every live listing is in our search.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/properties">Search verified properties</ButtonLink>
        <ButtonLink href="/" variant="secondary">Home</ButtonLink>
      </div>
    </Container>
  );
}
