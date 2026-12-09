"use client";

import { startCheckout } from "@/app/account/actions";
import { FormShell } from "@/components/forms/form-shell";
import { formatNgn } from "@/lib/format";

export interface PlanOption { code: string; kind: string; name: string; summary: string; price_ngn: number; duration_days: number | null }

export function CheckoutForm({ listingId, plans, needsFee, allowPeriod }: { listingId: string; plans: PlanOption[]; needsFee: boolean; allowPeriod: boolean }) {
  const fee = plans.find((p) => p.kind === "verification");
  const periods = plans.filter((p) => p.kind === "listing");
  const boosts = plans.filter((p) => p.kind === "boost");
  const row = "flex cursor-pointer items-start gap-3 rounded-[var(--radius-card)] border border-stone-200 bg-white p-4 has-[:checked]:border-verified-700 has-[:checked]:bg-verified-50";
  return (
    <FormShell action={startCheckout} submitLabel="Pay securely with Paystack" submitClassName="sm:self-start">
      {() => (
        <>
          <input type="hidden" name="listing_id" value={listingId} />
          {needsFee && fee && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 font-semibold text-ink-950">Verification</legend>
              <label className={row}>
                <input type="checkbox" name="plan" value={fee.code} defaultChecked className="mt-1 accent-verified-700" />
                <span className="flex-1"><span className="font-semibold text-ink-950">{fee.name}</span><span className="block text-sm text-ink-700">{fee.summary}</span></span>
                <span className="font-semibold text-ink-950">{formatNgn(fee.price_ngn)}</span>
              </label>
            </fieldset>
          )}
          {allowPeriod && periods.length > 0 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 font-semibold text-ink-950">Listing period <span className="font-normal text-ink-600">(starts the day it is verified)</span></legend>
              {periods.map((p) => (
                <label key={p.code} className={row}>
                  <input type="radio" name="plan" value={p.code} className="mt-1 accent-verified-700" />
                  <span className="flex-1"><span className="font-semibold text-ink-950">{p.name}</span><span className="block text-sm text-ink-700">{p.summary}</span></span>
                  <span className="font-semibold text-ink-950">{formatNgn(p.price_ngn)}</span>
                </label>
              ))}
            </fieldset>
          )}
          {allowPeriod && boosts.map((p) => (
            <label key={p.code} className={row}>
              <input type="checkbox" name="plan" value={p.code} className="mt-1 accent-verified-700" />
              <span className="flex-1"><span className="font-semibold text-ink-950">{p.name}</span><span className="block text-sm text-ink-700">{p.summary}</span></span>
              <span className="font-semibold text-ink-950">{formatNgn(p.price_ngn)}</span>
            </label>
          ))}
          <p className="text-xs text-ink-600">Card, bank transfer or USSD. Prices come from our server; you&apos;ll see the exact total on Paystack before you pay.</p>
        </>
      )}
    </FormShell>
  );
}
