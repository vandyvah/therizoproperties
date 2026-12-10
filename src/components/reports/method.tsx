import Link from "next/link";
import { MIN_LISTINGS, PRICE_REPORT_METHOD_VERSION } from "@/lib/price-report";

/** The method, the questions and how to cite: the same on the live report and every edition. */
export function MethodAndFaq({ faqs, citation }: { faqs: { q: string; a: string }[]; citation: string }) {
  return (
    <div className="mt-20 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
      <article className="prose-therizo">
        <h2 className="mt-0!" id="method">How the figures are made</h2>
        <ul>
          <li>
            <strong>Which listings count:</strong> only listings live on Therizo when the report is computed, which means each one
            passed <Link href="/how-we-verify">all six verification checks</Link>, is paid for and has not expired. Each property
            counts once.
          </li>
          <li>
            <strong>What is measured:</strong> the asking price set by the lister. Homes for sale, homes for rent (per year) and
            land are kept apart. Land is compared per square metre of plot; homes per square metre of floor area where the size is
            known.
          </li>
          <li>
            <strong>Median and typical range:</strong> the median is the middle asking price, so a few very expensive homes do not
            pull it up. The typical range is the middle half of asking prices (25th to 75th percentile).
          </li>
          <li>
            <strong>Minimum sample:</strong> a figure is published only when at least {MIN_LISTINGS} listings stand behind it.
            Smaller groups are counted in the city totals but not shown on their own.
          </li>
          <li>
            <strong>Rounding:</strong> figures are rounded to three significant figures.
          </li>
          <li>
            <strong>Updates and archive:</strong> this page updates as listings go live or leave. On the 1st of each month the
            figures are frozen as a dated edition that is never edited afterwards.
          </li>
          <li>
            <strong>Limits:</strong> this is not a valuation and not a survey of the whole market. Areas with few Therizo listings
            may not be representative. Method version {PRICE_REPORT_METHOD_VERSION}.
          </li>
        </ul>
        <h2>Questions</h2>
        {faqs.map((f) => (
          <div key={f.q}>
            <h3>{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}
      </article>
      <aside className="space-y-6">
        <div className="rounded-[var(--radius-card)] border hairline bg-white p-6">
          <p className="font-semibold text-ink-950">Cite this report</p>
          <p className="mt-2 break-words text-sm leading-relaxed text-ink-700">{citation}</p>
          <p className="mt-3 text-xs text-ink-600">Journalists and researchers may quote these figures with a link to this page.</p>
        </div>
        <div className="rounded-[var(--radius-card)] border hairline bg-white p-6">
          <p className="font-semibold text-ink-950">Before you pay for any property</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">A fair price means nothing if the title is bad.</p>
          <Link href="/guides/title-verification" className="mt-3 inline-block text-sm font-semibold text-verified-700 underline underline-offset-4">
            How to verify a property title in Nigeria
          </Link>
        </div>
      </aside>
    </div>
  );
}
