import Link from "next/link";
import { CircleCheck, Info, ShieldCheck } from "lucide-react";
import type { Listing } from "@/lib/types";
import { formatDate } from "@/lib/format";

/** Public summary only: what was checked, by whom (role/ref), when. Never private documents. */
export function VerificationReport({ l }: { l: Listing }) {
  const v = l.verification;
  return (
    <section aria-labelledby="verification" className="overflow-hidden rounded-[var(--radius-card)] border border-verified-100 bg-white">
      <header className="flex flex-col gap-4 bg-verified-50 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-full bg-verified-700 text-white">
            <ShieldCheck className="size-6" aria-hidden />
          </span>
          <div>
            <h2 id="verification" className="font-display text-2xl leading-tight text-ink-950">Verification report</h2>
            <p className="text-sm text-verified-800">All checks completed {formatDate(v.verifiedOn)}</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-ink-700 sm:text-right">
          <dt className="font-semibold">Title type</dt>
          <dd>{l.titleType}</dd>
          <dt className="font-semibold">Next review</dt>
          <dd>{formatDate(v.nextReviewDue)}</dd>
        </dl>
      </header>
      <ol className="divide-y divide-stone-200">
        {v.checks.map((c) => (
          <li key={c.key} className="flex gap-4 px-6 py-4">
            {c.result === "passed" ? (
              <CircleCheck className="mt-0.5 size-5 shrink-0 text-verified-700" aria-label="Passed" />
            ) : (
              <Info className="mt-0.5 size-5 shrink-0 text-brass-700" aria-label="Passed with a note" />
            )}
            <div>
              <h3 className="text-[0.9375rem] font-semibold text-ink-950">{c.label}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-600">{c.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <footer className="border-t hairline bg-stone-100/60 px-6 py-4 text-xs leading-relaxed text-ink-600">
        Checked by {v.reviewer}. Title documents are held privately and shown only to the lister and Therizo staff. This report reduces risk but is not legal advice; use your own lawyer before paying.{" "}
        <Link href="/how-we-verify" className="font-semibold text-verified-700 underline underline-offset-2">How we verify</Link>
      </footer>
    </section>
  );
}
