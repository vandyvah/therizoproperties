import Link from "next/link";
import { Container, PageHero } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { RoiCalculator } from "@/components/roi-calculator";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Rental yield and ROI calculator for Nigerian property",
  description: "Work out gross yield, net yield and payback for a Nigerian rental property, including legal, agency and title costs.",
  path: "/tools/roi-calculator",
  image: "/og/og-calculator.jpg",
});

export default function RoiPage() {
  return (
    <>
      <PageHero eyebrow="Tools" title="Rental yield and ROI calculator" intro="Include the costs people forget: legal and agency fees, consent and registration, service charge and empty months.">
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "ROI calculator", path: "/tools/roi-calculator" }]} />
      </PageHero>
      <Container className="py-14 sm:py-20">
        <RoiCalculator />
        <p className="mt-12 text-sm text-ink-600">How the numbers work: <Link href="/guides/roi-methodology" className="font-semibold text-verified-700 underline underline-offset-4">our ROI methodology</Link>.</p>
      </Container>
    </>
  );
}
