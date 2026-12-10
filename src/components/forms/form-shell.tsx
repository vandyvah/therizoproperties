"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import { CircleCheck, Info } from "lucide-react";
import type { FormState } from "@/lib/forms";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { Turnstile } from "./turnstile";

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

/**
 * Wraps a server-action form: shows field errors, a status message and a
 * honeypot. Children receive the current errors.
 *
 * With JavaScript, submit runs the action in a transition instead of through
 * the form's action prop, because React resets an action form after every
 * submit and would wipe what the person typed when validation fails. Without
 * JavaScript the action prop still submits the form natively.
 */
export function FormShell({
  action,
  submitLabel,
  children,
  className,
  submitClassName,
  turnstile = false,
}: {
  action: Action;
  submitLabel: string;
  children: (errors: Record<string, string>) => ReactNode;
  className?: string;
  submitClassName?: string;
  /** Adds the Cloudflare bot check (the server action must verify it). */
  turnstile?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, { ok: false });
  const errors = state.errors ?? {};
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };

  if (state.ok) {
    return (
      <div role="status" className="rounded-[var(--radius-card)] border border-verified-100 bg-verified-50 p-5 text-sm leading-relaxed text-verified-800">
        <CircleCheck className="mb-2 size-5" aria-hidden />
        {state.message}
      </div>
    );
  }

  return (
    <form action={formAction} onSubmit={onSubmit} className={cn("flex flex-col gap-4", className)} noValidate>
      {/* Honeypot, hidden from people and assistive tech. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {children(errors)}
      {turnstile && <Turnstile />}
      {state.message && !state.ok && (
        <p role="alert" className="flex items-center gap-2 text-sm font-medium text-danger-700">
          <Info className="size-4" aria-hidden /> {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className={submitClassName}>
        {pending ? "Sending…" : submitLabel}
      </Button>
    </form>
  );
}
