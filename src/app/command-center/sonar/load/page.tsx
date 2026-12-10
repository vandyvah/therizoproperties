import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { StaffForm } from "@/components/command-center/staff-form";
import { Field, Textarea } from "@/components/ui/form";
import { loadResearchAction } from "@/app/command-center/sonar-actions";
import { RESEARCH_EXAMPLE, SIGNALS } from "@/lib/sonar-research";

export const metadata = pageMetadata({ title: "Load research", description: "Staff.", path: "/command-center/sonar/load", noindex: true });

export default function LoadResearchPage() {
  return (
    <div className="max-w-4xl">
      <p className="text-sm"><Link className="text-verified-700 underline underline-offset-4" href="/command-center/sonar">← Sonar</Link></p>
      <h1 className="mt-2 font-display text-4xl text-ink-950">Load research</h1>
      <p className="mt-2 text-ink-700">
        Research is done by Claude in chat from public pages only (no logins, no CAPTCHAs, robots.txt respected, no photos kept), then pasted here as JSON.
        Each find is scored by the rules, checked against existing leads, and logged as a run. Contacts are kept only with the page where they were published, and never for anyone on the suppression list.
      </p>
      <StaffForm action={loadResearchAction} submitLabel="Load" className="mt-6">
        <Field label="Research batch (JSON)" htmlFor="rj" hint="Paste the batch exactly as it was produced.">
          <Textarea id="rj" name="json" rows={18} className="font-mono text-xs" spellCheck={false} placeholder={RESEARCH_EXAMPLE} />
        </Field>
      </StaffForm>
      <details className="mt-8 rounded-[var(--radius-card)] border border-stone-200 bg-white p-5">
        <summary className="cursor-pointer font-semibold text-ink-950">Format</summary>
        <pre className="mt-4 overflow-x-auto text-xs text-ink-800">{RESEARCH_EXAMPLE}</pre>
        <p className="mt-3 text-sm text-ink-700">Signals: {SIGNALS.join(", ")}. Suppliers go in <code>suppliers</code> with maker, category, distributor_status, evidence_urls and found_at.</p>
      </details>
    </div>
  );
}
