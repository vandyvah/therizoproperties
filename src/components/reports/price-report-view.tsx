import Link from "next/link";
import { MIN_LISTINGS, type PriceFigure, type PriceReport } from "@/lib/price-report";
import { formatNgn, formatNgnCompact } from "@/lib/format";
import { areaPath } from "@/lib/urls";

const money = (n?: number) => (n ? formatNgnCompact(n) : "—");
const range = (f: PriceFigure) => (f.low && f.high ? `${formatNgnCompact(f.low)} – ${formatNgnCompact(f.high)}` : "—");

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="bg-white p-5">
      <dt className="text-xs font-semibold uppercase tracking-wider text-ink-600">{label}</dt>
      <dd className="mt-2 font-display text-[1.625rem] leading-tight text-ink-950 sm:text-3xl">{value}</dd>
      <dd className="mt-1 text-xs text-ink-600">{note}</dd>
    </div>
  );
}

/** The figures of one price report. Used for the live report and for every archived edition. */
export function PriceReportView({ report: r }: { report: PriceReport }) {
  const count = (f: PriceFigure, noun: string) => (f.median ? `${f.count} ${noun}` : `${f.count} ${noun}, too few to publish`);
  return (
    <div className="flex flex-col gap-14">
      {r.isSample && (
        <p role="note" className="rounded-[var(--radius-card)] border border-brass-500 bg-brass-100 p-4 text-sm text-ink-800">
          <strong>Sample data.</strong> These figures are computed from the sample listings used to preview the site. They are not
          real market prices and must not be quoted.
        </p>
      )}

      <section aria-labelledby="key-figures">
        <h2 id="key-figures" className="t-display-sm text-ink-950">Key figures</h2>
        <dl className="mt-6 grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-stone-200 ring-1 ring-stone-200 sm:grid-cols-2 lg:grid-cols-4">
          <Tile label="Homes for sale · median" value={money(r.homesForSale.median)} note={count(r.homesForSale, "homes")} />
          <Tile label="Typical range (sale)" value={range(r.homesForSale)} note="Middle half of asking prices" />
          <Tile label="Rent · median per year" value={money(r.homesForRent.median)} note={count(r.homesForRent, "homes")} />
          <Tile label="Land · median per m²" value={money(r.land.medianPerSqm)} note={count(r.land, "plots")} />
        </dl>
      </section>

      <section aria-labelledby="by-area">
        <h2 id="by-area" className="t-display-sm text-ink-950">Prices by area</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-600">
          Areas are shown when at least {MIN_LISTINGS} verified listings stand behind a figure. Sorted by median asking price.
        </p>
        {r.areas.length ? (
          <div className="mt-6 overflow-x-auto rounded-[var(--radius-card)] ring-1 ring-stone-200">
            <table className="w-full min-w-[40rem] bg-white text-left text-sm">
              <caption className="sr-only">Asking prices of verified listings by area in {r.cityName}</caption>
              <thead className="bg-stone-50 text-xs uppercase tracking-wider text-ink-600">
                <tr>
                  <th scope="col" className="px-4 py-3">Area</th>
                  <th scope="col" className="px-4 py-3">Median (sale)</th>
                  <th scope="col" className="px-4 py-3">Typical range</th>
                  <th scope="col" className="px-4 py-3">Per m²</th>
                  <th scope="col" className="px-4 py-3">Homes</th>
                  <th scope="col" className="px-4 py-3">Median rent / year</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {r.areas.map((a) => (
                  <tr key={a.area}>
                    <th scope="row" className="px-4 py-3 font-semibold text-ink-950">
                      <Link href={areaPath(r.city, a.area)} className="hover:text-verified-700 hover:underline hover:underline-offset-4">{a.name}</Link>
                    </th>
                    <td className="px-4 py-3 tabular-nums">{money(a.homesForSale.median)}</td>
                    <td className="px-4 py-3 tabular-nums">{range(a.homesForSale)}</td>
                    <td className="px-4 py-3 tabular-nums">{money(a.homesForSale.medianPerSqm)}</td>
                    <td className="px-4 py-3 tabular-nums">{a.homesForSale.count}</td>
                    <td className="px-4 py-3 tabular-nums">{money(a.homesForRent.median)}{a.homesForRent.count ? ` (${a.homesForRent.count})` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-6 rounded-[var(--radius-card)] border border-dashed border-stone-300 bg-white p-6 text-ink-600">
            No area has {MIN_LISTINGS} or more verified listings yet, so no area figures are published.
          </p>
        )}
        {r.areasWithTooFew.length > 0 && (
          <p className="mt-3 text-sm text-ink-600">
            Counted in the city totals but too few to show on their own: {r.areasWithTooFew.join(", ")}.
          </p>
        )}
      </section>

      <section aria-labelledby="by-bedrooms">
        <h2 id="by-bedrooms" className="t-display-sm text-ink-950">Homes for sale by bedrooms</h2>
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-card)] ring-1 ring-stone-200">
          <table className="w-full min-w-[28rem] bg-white text-left text-sm">
            <caption className="sr-only">Asking prices of verified homes for sale by number of bedrooms in {r.cityName}</caption>
            <thead className="bg-stone-50 text-xs uppercase tracking-wider text-ink-600">
              <tr>
                <th scope="col" className="px-4 py-3">Bedrooms</th>
                <th scope="col" className="px-4 py-3">Median</th>
                <th scope="col" className="px-4 py-3">Typical range</th>
                <th scope="col" className="px-4 py-3">Homes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {r.byBedrooms.map((b) => (
                <tr key={b.bedrooms}>
                  <th scope="row" className="px-4 py-3 font-semibold text-ink-950">{b.bedrooms}</th>
                  <td className="px-4 py-3 tabular-nums">{money(b.homesForSale.median)}</td>
                  <td className="px-4 py-3 tabular-nums">{range(b.homesForSale)}</td>
                  <td className="px-4 py-3 tabular-nums">{b.homesForSale.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {r.homesForSale.median && (
          <p className="mt-3 text-sm text-ink-600">
            Exact median across all homes for sale: {formatNgn(r.homesForSale.median)} (rounded to three significant figures).
          </p>
        )}
      </section>
    </div>
  );
}
