"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { createConsentLink, type ConsentLinkState } from "@/app/command-center/sonar-actions";

/** Makes a single-use consent link. The token is shown once and only its hash is stored. */
export function ConsentLinkMaker({ leadId }: { leadId: string }) {
  const [state, setState] = useState<ConsentLinkState | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, start] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <div><Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => start(async () => { setCopied(false); setState(await createConsentLink(leadId)); })}>{busy ? "Making…" : "Make a consent link"}</Button></div>
      {state?.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-verified-800" : "text-sm text-danger-700"}>{state.message}</p>}
      {state?.url && (
        <div className="flex flex-wrap items-center gap-2">
          <code className="break-all rounded bg-stone-100 px-2 py-1 text-xs text-ink-900">{state.url}</code>
          <Button type="button" size="sm" variant="secondary" onClick={() => { void navigator.clipboard.writeText(state.url!); setCopied(true); }}>{copied ? "Copied" : "Copy"}</Button>
        </div>
      )}
    </div>
  );
}
