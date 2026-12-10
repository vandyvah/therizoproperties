"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Flag, X } from "lucide-react";
import { submitEnquiry, submitInspection, submitReport } from "@/app/actions";
import { FormShell } from "@/components/forms/form-shell";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/lib/cn";

const CONSENT = "I agree that Therizo may share my details with this lister and contact me about this enquiry. See the privacy policy.";

export function ListingContactForms({ listingId, defaultMessage, minDate }: { listingId: string; defaultMessage: string; minDate: string }) {
  const [tab, setTab] = useState<"enquire" | "inspect">("enquire");
  return (
    <div>
      <div role="tablist" aria-label="Contact options" className="mb-5 grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-stone-100 p-1">
        {(
          [
            ["enquire", "Send enquiry"],
            ["inspect", "Book inspection"],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            id={`tab-${v}`}
            role="tab"
            type="button"
            aria-selected={tab === v}
            aria-controls={`panel-${v}`}
            onClick={() => setTab(v)}
            className={cn("rounded-[8px] py-2 text-sm font-semibold", tab === v ? "bg-white text-ink-950 shadow-sm" : "text-ink-600 hover:text-ink-950")}
          >
            {l}
          </button>
        ))}
      </div>

      <div id="panel-enquire" role="tabpanel" aria-labelledby="tab-enquire" hidden={tab !== "enquire"}>
        <FormShell turnstile action={submitEnquiry} submitLabel="Send enquiry" submitClassName="w-full">
          {(e) => (
            <>
              <input type="hidden" name="listingId" value={listingId} />
              <Field label="Name" htmlFor="enq-name" error={e.name}>
                <Input id="enq-name" name="name" autoComplete="name" aria-invalid={!!e.name} required />
              </Field>
              <Field label="Email" htmlFor="enq-email" error={e.email}>
                <Input id="enq-email" name="email" type="email" autoComplete="email" aria-invalid={!!e.email} required />
              </Field>
              <Field label="Phone or WhatsApp" htmlFor="enq-phone" error={e.phone} optional>
                <Input id="enq-phone" name="phone" type="tel" autoComplete="tel" aria-invalid={!!e.phone} />
              </Field>
              <Field label="Message" htmlFor="enq-msg" error={e.message}>
                <Textarea id="enq-msg" name="message" defaultValue={defaultMessage} aria-invalid={!!e.message} rows={4} />
              </Field>
              <Checkbox name="consent" label={CONSENT} aria-invalid={!!e.consent} />
              {e.consent && <p className="-mt-2 text-xs font-medium text-danger-700">{e.consent}</p>}
            </>
          )}
        </FormShell>
      </div>

      <div id="panel-inspect" role="tabpanel" aria-labelledby="tab-inspect" hidden={tab !== "inspect"}>
        <FormShell turnstile action={submitInspection} submitLabel="Request inspection" submitClassName="w-full">
          {(e) => (
            <>
              <input type="hidden" name="listingId" value={listingId} />
              <Field label="Name" htmlFor="ins-name" error={e.name}>
                <Input id="ins-name" name="name" autoComplete="name" aria-invalid={!!e.name} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Field label="Email" htmlFor="ins-email" error={e.email}>
                  <Input id="ins-email" name="email" type="email" autoComplete="email" aria-invalid={!!e.email} />
                </Field>
                <Field label="Phone" htmlFor="ins-phone" error={e.phone}>
                  <Input id="ins-phone" name="phone" type="tel" autoComplete="tel" aria-invalid={!!e.phone} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Preferred date" htmlFor="ins-date" error={e.preferredDate}>
                  <Input id="ins-date" name="preferredDate" type="date" min={minDate} aria-invalid={!!e.preferredDate} />
                </Field>
                <Field label="Time" htmlFor="ins-time">
                  <Select id="ins-time" name="timeOfDay" defaultValue="either">
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="either">Either</option>
                  </Select>
                </Field>
              </div>
              <Field label="How" htmlFor="ins-mode">
                <Select id="ins-mode" name="mode" defaultValue="in-person">
                  <option value="in-person">In person</option>
                  <option value="video">Live video call (good for buyers abroad)</option>
                </Select>
              </Field>
              <Checkbox name="consent" label={CONSENT} aria-invalid={!!e.consent} />
              {e.consent && <p className="-mt-2 text-xs font-medium text-danger-700">{e.consent}</p>}
              <p className="text-xs text-ink-600">Inspections of Therizo listings are always free. Never pay a fee to view.</p>
            </>
          )}
        </FormShell>
      </div>
    </div>
  );
}

export function ReportListingButton({ listingId }: { listingId: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="inline-flex items-center gap-2 text-sm font-medium text-ink-600 underline-offset-4 hover:text-danger-700 hover:underline">
        <Flag className="size-4" aria-hidden /> Report this listing
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink-950/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[var(--radius-card)] bg-paper p-6 shadow-2xl">
          <div className="mb-4 flex items-start justify-between gap-4">
            <Dialog.Title className="font-display text-2xl text-ink-950">Report this listing</Dialog.Title>
            <Dialog.Close className="inline-flex size-9 items-center justify-center rounded-full hover:bg-stone-100" aria-label="Close">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mb-5 text-sm text-ink-600">Something wrong? Our verification team reviews every report and can take a listing down while we check.</Dialog.Description>
          <FormShell turnstile action={submitReport} submitLabel="Send report" submitClassName="w-full">
            {(e) => (
              <>
                <input type="hidden" name="listingId" value={listingId} />
                <Field label="What's wrong?" htmlFor="rep-reason">
                  <Select id="rep-reason" name="reason" defaultValue="fake-or-sold">
                    <option value="fake-or-sold">Property is fake, sold or let</option>
                    <option value="wrong-details">Details or price are wrong</option>
                    <option value="suspicious-lister">Lister seems suspicious</option>
                    <option value="asked-for-payment">I was asked to pay a fee or deposit</option>
                    <option value="other">Something else</option>
                  </Select>
                </Field>
                <Field label="Details" htmlFor="rep-details" error={e.details}>
                  <Textarea id="rep-details" name="details" aria-invalid={!!e.details} rows={4} />
                </Field>
                <Field label="Your email" htmlFor="rep-email" error={e.email} optional hint="So we can follow up. We won't share it with the lister.">
                  <Input id="rep-email" name="email" type="email" aria-invalid={!!e.email} />
                </Field>
              </>
            )}
          </FormShell>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
