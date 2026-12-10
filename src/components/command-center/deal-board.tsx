"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition, type DragEvent } from "react";
import { moveDeal } from "@/app/command-center/deal-actions";
import { BOARD_STAGES, dealValue, stageLabel, type Stage } from "@/lib/deals";
import { formatNgnCompact } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface BoardDeal {
  id: string;
  ref: string;
  title: string;
  stage: Stage;
  place: string | null;
  days: number;
  is_sample: boolean;
  sale_price_ngn: number | null;
  list_price_ngn: number | null;
  est_resale_ngn: number | null;
  offer_ngn: number | null;
  asking_price_ngn: number | null;
}

/**
 * Kanban of the acquisition pipeline. Drag a card to another column to move it; the
 * database checks each move (purchase price before Acquired, listing facts before Listed).
 * Moves that need more information (Sold, Dropped) are made on the deal page.
 */
export function DealBoard({ deals }: { deals: BoardDeal[] }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const [, start] = useTransition();
  const [shown, move] = useOptimistic(deals, (list, m: { id: string; stage: Stage }) => list.map((d) => (d.id === m.id ? { ...d, stage: m.stage, days: 0 } : d)));

  const drop = (stage: Stage) => (e: DragEvent) => {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData("text/deal");
    const deal = shown.find((d) => d.id === id);
    if (!deal || deal.stage === stage) return;
    if (stage === "sold") {
      setMessage({ ok: false, text: `To mark ${deal.ref} sold, open it and enter the sale price.` });
      return;
    }
    const fd = new FormData();
    fd.set("stage", stage);
    start(async () => {
      move({ id, stage });
      const r = await moveDeal(id, fd);
      setMessage({ ok: r.ok, text: r.ok ? `${deal.ref}: ${r.message}` : `${deal.ref} can't move to ${stageLabel(stage)}: ${r.message}` });
    });
  };

  return (
    <div>
      <p role="status" aria-live="polite" className={cn("min-h-6 text-sm", message?.ok ? "text-verified-800" : "text-danger-700")}>{message?.text}</p>
      <div className="mt-2 flex gap-3 overflow-x-auto pb-4" role="list" aria-label="Pipeline stages">
        {BOARD_STAGES.map((s) => {
          const cards = shown.filter((d) => d.stage === s.key);
          const value = cards.reduce((t, d) => t + dealValue(d), 0);
          return (
            <section
              key={s.key}
              role="listitem"
              aria-label={`${s.label}: ${cards.length} deals`}
              onDragOver={(e) => { e.preventDefault(); setOver(s.key); }}
              onDragLeave={() => setOver((o) => (o === s.key ? null : o))}
              onDrop={drop(s.key)}
              className={cn("flex w-64 shrink-0 flex-col rounded-[var(--radius-card)] bg-stone-100 p-2.5 transition-colors", over === s.key && "bg-brass-100 ring-2 ring-brass-500")}
            >
              <header className="px-1.5 pb-2.5 pt-1" title={s.hint}>
                <h2 className="flex items-baseline justify-between text-sm font-semibold text-ink-950">
                  {s.label}<span className="text-xs font-medium text-ink-600">{cards.length}</span>
                </h2>
                <p className="text-xs text-ink-600">{value ? formatNgnCompact(value) : "—"}</p>
              </header>
              <ul className="flex min-h-24 flex-col gap-2">
                {cards.map((d) => (
                  <li
                    key={d.id}
                    draggable
                    onDragStart={(e) => { e.dataTransfer.setData("text/deal", d.id); e.dataTransfer.effectAllowed = "move"; }}
                    className="cursor-grab rounded-xl border border-stone-200 bg-white p-3 shadow-sm active:cursor-grabbing"
                  >
                    <Link href={`/command-center/deals/${d.id}`} className="block font-semibold leading-snug text-ink-950 hover:underline">{d.title}</Link>
                    <p className="mt-1 text-xs text-ink-600">{d.ref}{d.place ? ` · ${d.place}` : ""}</p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink-900">{dealValue(d) ? formatNgnCompact(dealValue(d)) : "No figure yet"}</span>
                      <span className={cn(d.days > 14 ? "text-brass-700" : "text-ink-500")}>{d.days}d in stage</span>
                    </div>
                    {d.is_sample && <span className="mt-2 inline-block rounded bg-brass-100 px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-brass-800">Sample</span>}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
