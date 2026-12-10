"use client";

import { useMemo, useState } from "react";
import { StaffForm } from "./staff-form";
import { Field, Input } from "@/components/ui/form";
import { ASSUMPTION_LABELS, calculateOffer, offerInputSchema, type Assumptions } from "@/lib/offer";
import { formatNgn } from "@/lib/format";
import type { FormState } from "@/lib/forms";

type Values = Record<string, string>;
const digits = (v: string) => v.replace(/[^\d.]/g, "");
const group = (v: string) => (v === "" ? "" : Number(digits(v)).toLocaleString("en-NG"));

/**
 * Live offer calculator. Results update as you type; "Save" sends the inputs to the
 * server, which recomputes them before storing (the browser's numbers are not trusted).
 */
export function OfferCalculator({ action, assumptions, resale, repairs, asking, sampleAssumptions }: {
  action: (fd: FormData) => Promise<FormState>;
  assumptions: Assumptions;
  resale?: number | null;
  repairs?: number | null;
  asking?: number | null;
  sampleAssumptions: boolean;
}) {
  const [v, setV] = useState<Values>(() => ({
    resaleNgn: resale ? String(resale) : "",
    repairNgn: repairs ? String(repairs) : "",
    askingNgn: asking ? String(asking) : "",
    ...Object.fromEntries(Object.entries(assumptions).map(([k, n]) => [k, String(n)])),
  }));
  const [showAll, setShowAll] = useState(false);
  const result = useMemo(() => {
    const p = offerInputSchema.safeParse({ ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, digits(x)])), askingNgn: digits(v.askingNgn ?? "") || undefined });
    return p.success ? calculateOffer(p.data) : null;
  }, [v]);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: digits(e.target.value) }));

  const money = (k: string, label: string, hint?: string) => (
    <Field label={label} htmlFor={`oc-${k}`} hint={hint}>
      <Input id={`oc-${k}`} name={k} inputMode="numeric" value={group(v[k] ?? "")} onChange={set(k)} />
    </Field>
  );

  return (
    <StaffForm action={action} submitLabel="Save this calculation">
      <div className="grid gap-4 sm:grid-cols-3">
        {money("resaleNgn", "Resale value after works (₦)")}
        {money("repairNgn", "Repair estimate (₦)")}
        {money("askingNgn", "Seller's asking price (₦)", "Optional")}
      </div>
      <button type="button" onClick={() => setShowAll((s) => !s)} className="self-start text-sm font-medium text-ink-800 underline underline-offset-4">
        {showAll ? "Hide assumptions" : "Edit assumptions for this deal"}
      </button>
      <div className={showAll ? "grid gap-4 sm:grid-cols-3" : "hidden"}>
        {(Object.keys(ASSUMPTION_LABELS) as (keyof Assumptions)[]).map((k) => {
          const a = ASSUMPTION_LABELS[k];
          return (
            <Field key={k} label={`${a.label} (${a.unit})`} htmlFor={`oc-${k}`} hint={a.hint}>
              <Input id={`oc-${k}`} name={k} inputMode="decimal" value={a.unit === "₦" ? group(v[k] ?? "") : v[k] ?? ""} onChange={set(k)} />
            </Field>
          );
        })}
      </div>

      <div className="rounded-[var(--radius-card)] bg-ink-950 p-5 text-ink-200" aria-live="polite">
        <p className="t-eyebrow text-brass-500">Estimate{sampleAssumptions ? " · sample assumptions" : ""}</p>
        {!result ? (
          <p className="mt-2 text-sm">Enter the resale value to see a suggested maximum offer.</p>
        ) : !result.works ? (
          <p className="mt-2 font-display text-2xl text-paper">At these numbers the deal doesn&apos;t work.</p>
        ) : (
          <>
            <p className="mt-1 text-sm">Suggested maximum offer</p>
            <p className="font-display text-4xl text-paper">{formatNgn(result.maxOfferNgn)}</p>
          </>
        )}
        {result && (
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
            <div><dt className="text-ink-400">Repairs + contingency</dt><dd className="text-paper">{formatNgn(result.repairsNgn)}</dd></div>
            <div><dt className="text-ink-400">Buying fees + searches</dt><dd className="text-paper">{formatNgn(result.buyingFeesNgn)}</dd></div>
            <div><dt className="text-ink-400">Holding</dt><dd className="text-paper">{formatNgn(result.holdingNgn)}</dd></div>
            <div><dt className="text-ink-400">Finance</dt><dd className="text-paper">{formatNgn(result.financeNgn)}</dd></div>
            <div><dt className="text-ink-400">Selling fees</dt><dd className="text-paper">{formatNgn(result.sellingFeesNgn)}</dd></div>
            <div><dt className="text-ink-400">Target profit</dt><dd className="text-paper">{formatNgn(result.targetProfitNgn)}</dd></div>
          </dl>
        )}
        {result?.atAsking && (
          <p className="mt-4 border-t border-white/10 pt-3 text-sm">
            At the asking price:{" "}
            {result.atAsking.profitNgn >= 0
              ? <>profit about <strong className="text-paper">{formatNgn(result.atAsking.profitNgn)}</strong> ({result.atAsking.marginPct}% of resale)</>
              : <>a loss of about <strong className="text-danger-50">{formatNgn(-result.atAsking.profitNgn)}</strong></>}
            {result.atAsking.overMaxNgn > 0 ? <>, which is <strong className="text-brass-500">{formatNgn(result.atAsking.overMaxNgn)} above</strong> the maximum.</> : <>, within the maximum.</>}
          </p>
        )}
        <p className="mt-4 text-xs text-ink-400">An estimate to guide negotiation, not a valuation. Check fees with the lawyer on each deal.</p>
      </div>
    </StaffForm>
  );
}
