"use client";

import { submitContact, submitFraudReport, submitMaterials } from "@/app/actions";
import { MATERIAL_CATEGORIES } from "@/lib/forms";
import { FormShell } from "./form-shell";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";

export function ContactForm({ defaultTopic = "buying" }: { defaultTopic?: string }) {
  return (
    <FormShell turnstile action={submitContact} submitLabel="Send message" submitClassName="sm:self-start">
      {(e) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="c-name" error={e.name}>
              <Input id="c-name" name="name" autoComplete="name" aria-invalid={!!e.name} />
            </Field>
            <Field label="Email" htmlFor="c-email" error={e.email}>
              <Input id="c-email" name="email" type="email" autoComplete="email" aria-invalid={!!e.email} />
            </Field>
            <Field label="Phone or WhatsApp" htmlFor="c-phone" error={e.phone} optional>
              <Input id="c-phone" name="phone" type="tel" autoComplete="tel" aria-invalid={!!e.phone} />
            </Field>
            <Field label="Topic" htmlFor="c-topic">
              <Select id="c-topic" name="topic" defaultValue={defaultTopic}>
                <option value="buying">Buying or renting</option>
                <option value="listing">Listing a property</option>
                <option value="selling-to-therizo">Selling to Therizo</option>
                <option value="verification">A verification question</option>
                <option value="press">Press</option>
                <option value="other">Something else</option>
              </Select>
            </Field>
          </div>
          <Field label="Message" htmlFor="c-message" error={e.message}>
            <Textarea id="c-message" name="message" rows={5} aria-invalid={!!e.message} />
          </Field>
          <Checkbox name="consent" aria-invalid={!!e.consent} label="I agree that Therizo may use these details to reply to me, as described in the privacy policy." />
          {e.consent && <p className="-mt-2 text-xs font-medium text-danger-700">{e.consent}</p>}
        </>
      )}
    </FormShell>
  );
}

export function FraudReportForm() {
  return (
    <FormShell turnstile action={submitFraudReport} submitLabel="Send report" submitClassName="sm:self-start">
      {(e) => (
        <>
          <Field label="What happened?" htmlFor="f-what" error={e.what} hint="Include names, phone numbers, account numbers or links the scammer used. Don't include your own passwords or PINs.">
            <Textarea id="f-what" name="what" rows={6} aria-invalid={!!e.what} />
          </Field>
          <Field label="Where did you see the property?" htmlFor="f-where" optional>
            <Input id="f-where" name="where" placeholder="Website, social media page, phone number…" />
          </Field>
          <Field label="Your email" htmlFor="f-email" error={e.email} optional hint="Only if you'd like us to follow up.">
            <Input id="f-email" name="email" type="email" aria-invalid={!!e.email} />
          </Field>
        </>
      )}
    </FormShell>
  );
}

export function MaterialsForm() {
  return (
    <FormShell turnstile action={submitMaterials} submitLabel="Request a quote" submitClassName="sm:self-start">
      {(e) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="m-name" error={e.name}>
              <Input id="m-name" name="name" autoComplete="name" aria-invalid={!!e.name} />
            </Field>
            <Field label="I am a" htmlFor="m-role" error={e.role}>
              <Select id="m-role" name="role" defaultValue="" aria-invalid={!!e.role}>
                <option value="" disabled>Choose…</option>
                <option value="developer">Developer</option>
                <option value="contractor">Contractor</option>
                <option value="owner">Property owner building</option>
                <option value="other">Other</option>
              </Select>
            </Field>
            <Field label="Phone or WhatsApp" htmlFor="m-phone" error={e.phone}>
              <Input id="m-phone" name="phone" type="tel" autoComplete="tel" aria-invalid={!!e.phone} />
            </Field>
            <Field label="Email" htmlFor="m-email" error={e.email}>
              <Input id="m-email" name="email" type="email" autoComplete="email" aria-invalid={!!e.email} />
            </Field>
            <Field label="Site location" htmlFor="m-site" error={e.siteLocation} hint="Area and city, e.g. Lokogoma, Abuja">
              <Input id="m-site" name="siteLocation" aria-invalid={!!e.siteLocation} />
            </Field>
            <Field label="When do you need delivery?" htmlFor="m-when" error={e.timeline}>
              <Select id="m-when" name="timeline" defaultValue="" aria-invalid={!!e.timeline}>
                <option value="" disabled>Choose…</option>
                <option value="this-week">This week</option>
                <option value="2-weeks">Within 2 weeks</option>
                <option value="this-month">This month</option>
                <option value="planning">Still planning</option>
              </Select>
            </Field>
          </div>
          <fieldset>
            <legend className="text-sm font-semibold text-ink-900">Materials</legend>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MATERIAL_CATEGORIES.map((c) => (
                <Checkbox key={c} name="categories" value={c} label={c} />
              ))}
            </div>
            {e.categories && <p className="mt-1.5 text-xs font-medium text-danger-700">{e.categories}</p>}
          </fieldset>
          <Field label="Items, specification and quantity" htmlFor="m-items" error={e.items} hint="e.g. Dangote 42.5R cement, 600 bags; 12mm rebar, 4 tonnes. If you have a bill of quantities, say so and we'll ask for it.">
            <Textarea id="m-items" name="items" rows={5} aria-invalid={!!e.items} />
          </Field>
          <Checkbox name="consent" aria-invalid={!!e.consent} label="I agree that Therizo may use these details to prepare a quote and contact me." />
          {e.consent && <p className="-mt-2 text-xs font-medium text-danger-700">{e.consent}</p>}
        </>
      )}
    </FormShell>
  );
}
