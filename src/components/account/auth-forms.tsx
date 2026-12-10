"use client";

import Link from "next/link";
import { signIn, signUp } from "@/app/account/actions";
import { FormShell } from "@/components/forms/form-shell";
import { Turnstile } from "@/components/forms/turnstile";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";

export function SignInForm({ next }: { next?: string }) {
  return (
    <FormShell action={signIn} submitLabel="Sign in">
      {(e) => (
        <>
          <input type="hidden" name="next" value={next ?? "/account"} />
          <Field label="Email" htmlFor="si-email" error={e.email}>
            <Input id="si-email" name="email" type="email" autoComplete="email" aria-invalid={!!e.email} required />
          </Field>
          <Field label="Password" htmlFor="si-password" error={e.password}>
            <Input id="si-password" name="password" type="password" autoComplete="current-password" aria-invalid={!!e.password} required />
          </Field>
        </>
      )}
    </FormShell>
  );
}

export function SignUpForm({ next }: { next?: string }) {
  return (
    <FormShell action={signUp} submitLabel="Create account">
      {(e) => (
        <>
          {next && <input type="hidden" name="next" value={next} />}
          <Field label="I am" htmlFor="su-type" error={e.account_type}>
            <Select id="su-type" name="account_type" defaultValue="" aria-invalid={!!e.account_type}>
              <option value="" disabled>Choose one</option>
              <option value="owner">A property owner</option>
              <option value="agent">An estate agent</option>
              <option value="developer">A developer</option>
            </Select>
          </Field>
          <Field label="Full name" htmlFor="su-name" error={e.full_name}>
            <Input id="su-name" name="full_name" autoComplete="name" aria-invalid={!!e.full_name} />
          </Field>
          <Field label="Company" htmlFor="su-company" optional hint="Agency or development company, if any.">
            <Input id="su-company" name="company" autoComplete="organization" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" htmlFor="su-email" error={e.email}>
              <Input id="su-email" name="email" type="email" autoComplete="email" aria-invalid={!!e.email} />
            </Field>
            <Field label="Mobile number" htmlFor="su-phone" error={e.phone} hint="We'll text you a code to confirm it.">
              <Input id="su-phone" name="phone" type="tel" autoComplete="tel" placeholder="0803 123 4567" aria-invalid={!!e.phone} />
            </Field>
          </div>
          <Field label="Password" htmlFor="su-password" error={e.password} hint="At least 10 characters.">
            <Input id="su-password" name="password" type="password" autoComplete="new-password" aria-invalid={!!e.password} />
          </Field>
          <Checkbox
            name="terms"
            label={<>I agree to the <Link className="font-semibold text-verified-700 underline" href="/terms">terms</Link> and the <Link className="font-semibold text-verified-700 underline" href="/privacy">privacy notice</Link>, including identity checks on everything I list.</>}
          />
          {e.terms && <p role="alert" className="-mt-2 text-xs font-medium text-danger-700">{e.terms}</p>}
          <Turnstile />
        </>
      )}
    </FormShell>
  );
}
