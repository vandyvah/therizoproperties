"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { FormState } from "@/lib/forms";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/** A small form for a bound staff action; shows the result inline and keeps the form. */
export function StaffForm({ action, submitLabel, children, className, variant = "primary" }: {
  action: (fd: FormData) => Promise<FormState>; submitLabel: string; children?: ReactNode; className?: string; variant?: "primary" | "verified" | "secondary";
}) {
  const [state, setState] = useState<FormState | null>(null);
  const [busy, start] = useTransition();
  return (
    <form className={cn("flex flex-col gap-3", className)} onSubmit={(e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      start(async () => setState(await action(fd)));
    }}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" variant={variant} disabled={busy}>{busy ? "Saving…" : submitLabel}</Button>
        {state?.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-verified-800" : "text-sm text-danger-700"}>{state.message}</p>}
      </div>
    </form>
  );
}
