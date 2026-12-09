import Link from "next/link";
import { Container, PageHero } from "@/components/ui/layout";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { FraudReportForm } from "@/components/forms/simple-forms";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Report property fraud",
  description: "Report a property scam, fake listing or someone impersonating Therizo. Your report helps protect other buyers.",
  path: "/report-fraud",
});

export default function ReportFraudPage() {
  return (
    <>
      <PageHero eyebrow="Report fraud" title="Seen a property scam? Tell us." intro="Fake listings, forged titles, people asking for 'inspection fees', or anyone pretending to be Therizo. We use every report to warn buyers and remove bad listers.">
        <Breadcrumbs className="mt-8" items={[{ name: "Home", path: "/" }, { name: "Report fraud", path: "/report-fraud" }]} />
      </PageHero>
      <Container className="grid gap-12 py-16 sm:py-20 lg:grid-cols-[1fr_1.4fr]">
        <div className="prose-therizo">
          <h2 className="mt-0!">If you have already paid</h2>
          <ol>
            <li>Call your bank immediately and ask them to stop or recall the transfer.</li>
            <li>Report it to the police and keep the report number.</li>
            <li>Keep every message, receipt and phone number.</li>
          </ol>
          <h2>Therizo will never</h2>
          <ul>
            <li>Ask you to pay to view a property.</li>
            <li>Ask you to send purchase money to Therizo or a staff member&apos;s account.</li>
            <li>Contact you from a number other than our published one.</li>
          </ul>
          <p>Reporting a specific Therizo listing? Use <strong>Report this listing</strong> on its page. Read <Link href="/guides/avoid-property-scams">how to avoid property scams</Link>.</p>
        </div>
        <div className="rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)] ring-1 ring-stone-200 sm:p-10">
          <FraudReportForm />
        </div>
      </Container>
    </>
  );
}
