"use client";

import { useMemo, useState } from "react";
import { ROI_DEFAULTS, calculateRoi, type RoiInput } from "@/lib/roi";
import { formatNgn } from "@/lib/format";
import { Field, Input } from "@/components/ui/form";

const FIELDS: { key: keyof RoiInput; label: string; unit: "₦" | "%" | "months"; group: "Purchase" | "Income and costs" }[] = [
  { key: "price", label: "Purchase price", unit: "₦", group: "Purchase" },
  { key: "legalPct", label: "Legal fees", unit: "%", group: "Purchase" },
  { key: "agencyPct", label: "Agency fees", unit: "%", group: "Purchase" },
  { key: "titlePct", label: "Consent, stamp duty, registration", unit: "%", group: "Purchase" },
  { key: "renovation", label: "Renovation and furnishing", unit: "₦", group: "Purchase" },
  { key: "annualRent", label: "Annual rent", unit: "₦", group: "Income and costs" },
  { key: "serviceCharge", label: "Service charge (per year)", unit: "₦", group: "Income and costs" },
  { key: "maintenancePct", label: "Maintenance (of rent)", unit: "%", group: "Income and costs" },
  { key: "managementPct", label: "Management (of rent)", unit: "%", group: "Income and costs" },
  { key: "voidMonths", label: "Empty months per year", unit: "months", group: "Income and costs" },
  { key: "insurance", label: "Insurance (per year)", unit: "₦", group: "Income and costs" },
];

export function RoiCalculator() {
  const [v, setV] = useState<RoiInput>(ROI_DEFAULTS);
  const r = useMemo(() => calculateRoi(v), [v]);
  const set = (k: keyof RoiInput, raw: string) => {
    const n = Number(raw.replace(/[^\d.]/g, ""));
    setV((s) => ({ ...s, [k]: Number.isFinite(n) ? n : 0 }));
  };

  return (
    <>
    <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
      <form className="space-y-10" onSubmit={(e) => e.preventDefault()} aria-label="ROI inputs">
        {(["Purchase", "Income and costs"] as const).map((g) => (
          <fieldset key={g}>
            <legend className="mb-4 font-display text-2xl text-ink-950">{g}</legend>
            <div className="grid grid-cols-2 gap-4">
              {FIELDS.filter((f) => f.group === g).map((f) => (
                <Field key={f.key} label={`${f.label} (${f.unit})`} htmlFor={`roi-${f.key}`} className={f.unit === "₦" ? "col-span-2 sm:col-span-1" : undefined}>
                  <Input
                    id={`roi-${f.key}`}
                    inputMode="decimal"
                    value={f.unit === "₦" ? new Intl.NumberFormat("en-NG").format(v[f.key]) : String(v[f.key])}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                </Field>
              ))}
            </div>
          </fieldset>
        ))}
      </form>
      <aside aria-live="polite" className="self-start rounded-[var(--radius-card)] bg-ink-950 p-8 text-paper lg:sticky lg:top-24">
        <p className="t-eyebrow text-brass-500">Results (estimates)</p>
        <dl className="mt-6 space-y-5">
          <div><dt className="text-sm text-ink-200">Total cost to buy</dt><dd className="font-display text-3xl">{formatNgn(r.totalCost)}</dd></div>
          <div className="grid grid-cols-2 gap-4">
            <div><dt className="text-sm text-ink-200">Gross yield</dt><dd className="font-display text-3xl">{r.grossYield.toFixed(1)}%</dd></div>
            <div><dt className="text-sm text-ink-200">Net yield</dt><dd className="font-display text-3xl">{r.netYield.toFixed(1)}%</dd></div>
          </div>
          <div><dt className="text-sm text-ink-200">Net income per year</dt><dd className="font-display text-3xl">{formatNgn(r.netIncome)}</dd></div>
          <div><dt className="text-sm text-ink-200">Payback period</dt><dd className="font-display text-3xl">{r.paybackYears ? `${r.paybackYears.toFixed(1)} years` : "Not reached"}</dd></div>
        </dl>
        <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-ink-400">Estimates only, before tax, inflation and currency movements. Use real rents for the area.</p>
      </aside>
    </div>
      {/* Mobile: keep the headline result in view while editing inputs. */}
      <div aria-hidden className="sticky bottom-0 z-30 -mx-5 mt-10 flex items-center justify-between gap-4 border-t border-white/10 bg-ink-950 px-5 py-3 text-paper lg:hidden">
        <span className="text-sm text-ink-200">Net yield <strong className="font-display text-xl text-paper">{r.netYield.toFixed(1)}%</strong></span>
        <span className="text-sm text-ink-200">Payback <strong className="font-display text-xl text-paper">{r.paybackYears ? `${r.paybackYears.toFixed(1)} yrs` : "n/a"}</strong></span>
      </div>
    </>
  );
}
