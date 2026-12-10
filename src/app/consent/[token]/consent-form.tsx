"use client";

import { FormShell } from "@/components/forms/form-shell";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { PROPERTY_TYPES } from "@/lib/constants";
import { TYPE_LABEL } from "@/lib/format";
import { TITLE_TYPES } from "@/lib/listing-form";
import { giveConsent } from "./actions";

interface Values { signer_name: string; title: string; kind: string; purpose: "buy" | "rent"; price_ngn: number | null; title_type: string; area_id: string; bedrooms: number | null }

export function ConsentForm({ token, areas, values }: { token: string; areas: { id: string; name: string }[]; values: Values }) {
  return (
    <FormShell action={giveConsent.bind(null, token)} submitLabel="I agree: create my draft listing" submitClassName="sm:self-start" className="mt-4">
      {(e) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your full name" htmlFor="c-name" error={e.signer_name}><Input id="c-name" name="signer_name" defaultValue={values.signer_name} autoComplete="name" /></Field>
            <Field label="You are" htmlFor="c-role" error={e.signer_role}>
              <Select id="c-role" name="signer_role" defaultValue=""><option value="" disabled>Choose…</option><option value="owner">The owner</option><option value="agent">The owner&apos;s authorised agent</option></Select>
            </Field>
          </div>
          <Field label="Listing title" htmlFor="c-title" error={e.title}><Input id="c-title" name="title" defaultValue={values.title} maxLength={120} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Type" htmlFor="c-kind" error={e.kind}>
              <Select id="c-kind" name="kind" defaultValue={values.kind}><option value="" disabled>Choose…</option>{PROPERTY_TYPES.map((k) => <option key={k} value={k}>{TYPE_LABEL[k]}</option>)}</Select>
            </Field>
            <Field label="For" htmlFor="c-purpose" error={e.purpose}>
              <Select id="c-purpose" name="purpose" defaultValue={values.purpose}><option value="buy">Sale</option><option value="rent">Rent</option></Select>
            </Field>
            <Field label="Bedrooms" htmlFor="c-beds" error={e.bedrooms} optional><Input id="c-beds" name="bedrooms" type="number" min={0} max={30} defaultValue={values.bedrooms ?? ""} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Price (₦)" htmlFor="c-price" error={e.price_ngn}><Input id="c-price" name="price_ngn" inputMode="numeric" defaultValue={values.price_ngn ?? ""} /></Field>
            <Field label="Title document" htmlFor="c-tt" error={e.title_type}>
              <Select id="c-tt" name="title_type" defaultValue={TITLE_TYPES.includes(values.title_type as never) ? values.title_type : ""}><option value="" disabled>Choose…</option>{TITLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select>
            </Field>
            <Field label="Area" htmlFor="c-area" error={e.area_id}>
              <Select id="c-area" name="area_id" defaultValue={values.area_id}><option value="" disabled>Choose…</option>{areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
            </Field>
          </div>
          <Checkbox name="agree" label="I have read the statement above and give my consent." aria-invalid={Boolean(e.agree)} />
          {e.agree && <p className="text-sm text-danger-700">{e.agree}</p>}
        </>
      )}
    </FormShell>
  );
}
