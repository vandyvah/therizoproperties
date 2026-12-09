"use client";

import { sendPhoneCode, verifyPhoneCode } from "@/app/account/actions";
import { FormShell } from "@/components/forms/form-shell";
import { Field, Input } from "@/components/ui/form";

export function SendCodeForm({ phone, next }: { phone: string; next?: string }) {
  return (
    <FormShell action={sendPhoneCode} submitLabel="Text me a code" submitClassName="sm:self-start">
      {(e) => (
        <>
          {next && <input type="hidden" name="next" value={next} />}
          <Field label="Mobile number" htmlFor="p-phone" error={e.phone}>
            <Input id="p-phone" name="phone" type="tel" autoComplete="tel" defaultValue={phone} placeholder="0803 123 4567" aria-invalid={!!e.phone} />
          </Field>
        </>
      )}
    </FormShell>
  );
}

export function VerifyCodeForm({ next }: { next?: string }) {
  return (
    <FormShell action={verifyPhoneCode} submitLabel="Confirm number" submitClassName="sm:self-start">
      {(e) => (
        <>
          <input type="hidden" name="next" value={next ?? "/account"} />
          <Field label="6-digit code" htmlFor="p-code" error={e.code}>
            <Input id="p-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="max-w-40 tracking-[0.3em]" aria-invalid={!!e.code} />
          </Field>
        </>
      )}
    </FormShell>
  );
}
