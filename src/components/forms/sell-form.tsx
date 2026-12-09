"use client";

import { submitSell } from "@/app/actions";
import { FormShell } from "./form-shell";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";

const DOCS = [
  ["c-of-o", "Certificate of Occupancy"],
  ["governors-consent", "Governor's / Minister's Consent"],
  ["r-of-o", "Right of Occupancy"],
  ["deed-of-assignment", "Deed of Assignment"],
  ["survey-plan", "Survey plan"],
  ["building-approval", "Building approval"],
  ["none", "None / not sure"],
] as const;

export function SellForm() {
  return (
    <FormShell action={submitSell} submitLabel="Submit property for review" submitClassName="sm:w-auto sm:self-start" className="gap-6">
      {(e) => (
        <>
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-2xl text-ink-950">About you</legend>
            <Field label="Full name" htmlFor="s-name" error={e.name} className="sm:col-span-2">
              <Input id="s-name" name="name" autoComplete="name" aria-invalid={!!e.name} />
            </Field>
            <Field label="Email" htmlFor="s-email" error={e.email}>
              <Input id="s-email" name="email" type="email" autoComplete="email" aria-invalid={!!e.email} />
            </Field>
            <Field label="Phone or WhatsApp" htmlFor="s-phone" error={e.phone}>
              <Input id="s-phone" name="phone" type="tel" autoComplete="tel" aria-invalid={!!e.phone} />
            </Field>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-2xl text-ink-950">The property</legend>
            <Field label="City" htmlFor="s-city">
              <Select id="s-city" name="city" defaultValue="abuja">
                <option value="abuja">Abuja</option>
                <option value="lagos">Lagos</option>
                <option value="port-harcourt">Port Harcourt</option>
                <option value="other">Elsewhere in Nigeria</option>
              </Select>
            </Field>
            <Field label="Area or address" htmlFor="s-address" error={e.address}>
              <Input id="s-address" name="address" placeholder="e.g. 3rd Avenue, Gwarinpa" aria-invalid={!!e.address} />
            </Field>
            <Field label="Property type" htmlFor="s-type" error={e.type}>
              <Input id="s-type" name="type" placeholder="e.g. 4-bed terrace, land" aria-invalid={!!e.type} />
            </Field>
            <Field label="Condition" htmlFor="s-condition">
              <Select id="s-condition" name="condition" defaultValue="good">
                <option value="good">Good, ready to live in</option>
                <option value="needs-cosmetic-work">Needs cosmetic work</option>
                <option value="needs-major-repairs">Needs major repairs</option>
                <option value="uncompleted-building">Uncompleted building</option>
                <option value="land">Land only</option>
              </Select>
            </Field>
            <Field label="Main reason for selling" htmlFor="s-reason">
              <Select id="s-reason" name="reason" defaultValue="urgent-sale">
                <option value="urgent-sale">Urgent sale</option>
                <option value="relocation">Relocation</option>
                <option value="debt">Debt</option>
                <option value="inheritance">Inheritance</option>
                <option value="repairs-needed">Repairs I can&apos;t fund</option>
                <option value="other">Other</option>
              </Select>
            </Field>
            <Field label="When do you need to sell?" htmlFor="s-timeline">
              <Select id="s-timeline" name="timeline" defaultValue="within-1-month">
                <option value="within-2-weeks">Within 2 weeks</option>
                <option value="within-1-month">Within a month</option>
                <option value="within-3-months">Within 3 months</option>
                <option value="flexible">Flexible</option>
              </Select>
            </Field>
            <Field label="Asking price (₦)" htmlFor="s-price" error={e.askingPrice} optional hint="Leave blank if you'd like an offer.">
              <Input id="s-price" name="askingPrice" inputMode="numeric" aria-invalid={!!e.askingPrice} />
            </Field>
          </fieldset>

          <fieldset>
            <legend className="mb-3 font-display text-2xl text-ink-950">Documents you have</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {DOCS.map(([v, l]) => (
                <Checkbox key={v} name="documents" value={v} label={l} />
              ))}
            </div>
            <p className="mt-3 text-xs text-ink-600">Don&apos;t send documents yet. If we can make an offer, we&apos;ll ask for them through a secure upload, along with photos.</p>
          </fieldset>

          <Field label="Anything else we should know?" htmlFor="s-notes" optional>
            <Textarea id="s-notes" name="notes" rows={4} placeholder="Occupants, repairs needed, family situation, anything that affects the sale." />
          </Field>

          <div>
            <Checkbox
              name="consent"
              aria-invalid={!!e.consent}
              label="I'm the owner or authorised to act for the owner. I agree that Therizo may store these details to review the property and contact me about it, as described in the privacy policy."
            />
            {e.consent && <p className="mt-2 text-xs font-medium text-danger-700">{e.consent}</p>}
          </div>
        </>
      )}
    </FormShell>
  );
}
