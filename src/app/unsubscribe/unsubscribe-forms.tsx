"use client";

import { FormShell } from "@/components/forms/form-shell";
import { Field, Input } from "@/components/ui/form";
import { unsubscribeManual, unsubscribeSigned } from "./actions";

export function UnsubscribeForms({ signed }: { signed: { c: string; s: string; masked: string } | null }) {
  return (
    <div className="flex flex-col gap-10">
      {signed && (
        <section aria-labelledby="one-click" className="rounded-[var(--radius-card)] border border-stone-200 bg-white p-6">
          <h2 id="one-click" className="font-display text-2xl text-ink-950">Stop messages to {signed.masked}</h2>
          <FormShell action={unsubscribeSigned} submitLabel="Unsubscribe" submitClassName="sm:self-start" className="mt-4">
            {() => (<><input type="hidden" name="c" value={signed.c} /><input type="hidden" name="s" value={signed.s} /></>)}
          </FormShell>
        </section>
      )}
      <section aria-labelledby="manual">
        <h2 id="manual" className="font-display text-2xl text-ink-950">{signed ? "Or another address or number" : "Enter your email or phone number"}</h2>
        <FormShell turnstile action={unsubscribeManual} submitLabel="Unsubscribe" submitClassName="sm:self-start" className="mt-4">
          {(errors) => (
            <Field label="Email address or phone number" htmlFor="contact" error={errors.contact}>
              <Input id="contact" name="contact" autoComplete="email" required aria-invalid={Boolean(errors.contact)} />
            </Field>
          )}
        </FormShell>
      </section>
    </div>
  );
}
