"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Select } from "@/components/ui/form";
import { SORTS, type Sort } from "@/lib/constants";

/** Sort select: navigates on change (the filter form also carries sort for no-JS visitors). */
export function SortSelect({ value, hrefFor }: { value: Sort; hrefFor: Record<Sort, string> }) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort" className="text-sm text-ink-600">Sort</label>
      <Select
        id="sort"
        name="sort"
        value={value}
        onChange={(e) => router.push(hrefFor[e.target.value as Sort], { scroll: false })}
        className="h-10 cursor-pointer text-sm font-medium"
      >
        {(Object.keys(SORTS) as Sort[]).map((s) => (
          <option key={s} value={s}>{SORTS[s]}</option>
        ))}
      </Select>
    </div>
  );
}

/** Mobile filter drawer: bottom sheet holding the same GET form as the desktop sidebar. */
export function FilterDrawer({ children, activeCount }: { children: ReactNode; activeCount: number }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="inline-flex h-10 items-center gap-2 rounded-full border border-stone-300 bg-white px-4 text-sm font-semibold text-ink-950 lg:hidden">
        <SlidersHorizontal className="size-4" aria-hidden />
        Filters
        {activeCount > 0 && <span className="flex size-5 items-center justify-center rounded-full bg-ink-950 text-[0.6875rem] text-paper">{activeCount}</span>}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink-950/40 data-[state=open]:animate-[fade_.2s_ease]" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-[20px] bg-paper shadow-2xl outline-none data-[state=open]:animate-[slideup_.3s_var(--ease-out-soft)]">
          <div className="flex items-center justify-between border-b hairline px-5 py-4">
            <Dialog.Title className="font-display text-2xl">Filters</Dialog.Title>
            <Dialog.Close className="inline-flex size-10 items-center justify-center rounded-full hover:bg-stone-100" aria-label="Close filters">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Narrow the list of verified properties</Dialog.Description>
          <div className="overflow-y-auto px-5 py-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
