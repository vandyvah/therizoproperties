"use client";

import { useState } from "react";
import { StaffForm } from "./staff-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { STAGES, type Stage } from "@/lib/deals";
import type { FormState } from "@/lib/forms";

/** Move a deal to any stage; asks for the extra facts Sold and Dropped need. */
export function MoveDealForm({ action, current }: { action: (fd: FormData) => Promise<FormState>; current: Stage }) {
  const [stage, setStage] = useState<Stage>(current);
  const hint = STAGES.find((s) => s.key === stage)?.hint;
  return (
    <StaffForm action={action} submitLabel="Move deal" variant="secondary">
      <Field label="Move to" htmlFor="move-stage" hint={stage !== current ? hint : undefined}>
        <Select id="move-stage" name="stage" value={stage} onChange={(e) => setStage(e.target.value as Stage)}>
          {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}{s.key === current ? " (current)" : ""}</option>)}
        </Select>
      </Field>
      {stage === "dropped" && (
        <Field label="Why is it dropped?" htmlFor="move-reason"><Textarea id="move-reason" name="dropped_reason" rows={2} required /></Field>
      )}
      {stage === "sold" && (
        <Field label="Sale price (₦)" htmlFor="move-sale"><Input id="move-sale" name="sale_price_ngn" inputMode="numeric" required /></Field>
      )}
    </StaffForm>
  );
}
