"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { PROPERTY_TYPES } from "@/lib/constants";
import { TYPE_LABEL } from "@/lib/format";
import { cn } from "@/lib/cn";

const TABS = [
  { value: "buy", label: "Buy" },
  { value: "rent", label: "Rent" },
  { value: "land", label: "Land" },
] as const;

const BUY_PRICES = [50, 100, 200, 300, 500, 1000, 2000].map((m) => m * 1_000_000);
const RENT_PRICES = [3, 5, 8, 12, 20, 35].map((m) => m * 1_000_000);
const fmt = (n: number) => (n >= 1e9 ? `₦${n / 1e9}bn` : `₦${n / 1e6}m`);

const selectCls =
  "h-12 w-full cursor-pointer appearance-none rounded-[10px] border-0 bg-transparent px-3 text-[0.9375rem] font-medium text-ink-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-verified-700";

/** Plain GET form to /properties: works without JavaScript; JS only drives the tabs. */
export type SearchPlace = { slug: string; name: string; areas: { slug: string; name: string }[]; preview: boolean };

export function HeroSearch({ places }: { places: SearchPlace[] }) {
  const [purpose, setPurpose] = useState<(typeof TABS)[number]["value"]>("buy");
  const [city, setCity] = useState("abuja");
  const prices = purpose === "rent" ? RENT_PRICES : BUY_PRICES;

  return (
    <form action="/properties" method="get" role="search" aria-label="Search verified properties" className="w-full max-w-4xl">
      <div role="radiogroup" aria-label="What are you looking for?" className="mb-3 inline-flex rounded-full bg-ink-950/55 p-1 backdrop-blur-md">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={purpose === t.value}
            onClick={() => setPurpose(t.value)}
            className={cn(
              "rounded-full px-5 py-2 text-sm font-semibold transition-colors",
              purpose === t.value ? "bg-paper text-ink-950" : "text-paper/85 hover:text-paper",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <input type="hidden" name="purpose" value={purpose} />
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[16px] bg-stone-200 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] ring-1 ring-black/5 md:grid-cols-[1.1fr_1.3fr_1fr_1fr_0.8fr_auto]">
        <label className="col-span-1 bg-white px-2 pt-2">
          <span className="block px-3 text-[0.6875rem] font-bold uppercase tracking-wider text-ink-600">City</span>
          <select name="city" value={city} onChange={(e) => setCity(e.target.value)} className={selectCls}>
            {places.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
                {c.preview ? " (preview)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-1 bg-white px-2 pt-2">
          <span className="block px-3 text-[0.6875rem] font-bold uppercase tracking-wider text-ink-600">Area</span>
          <select name="area" defaultValue="" className={selectCls} key={city}>
            <option value="">Any area</option>
            {(places.find((c) => c.slug === city)?.areas ?? []).map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className={cn("col-span-1 bg-white px-2 pt-2", purpose === "land" && "hidden md:block md:opacity-40")}>
          <span className="block px-3 text-[0.6875rem] font-bold uppercase tracking-wider text-ink-600">Type</span>
          <select name="type" defaultValue="" className={selectCls} disabled={purpose === "land"}>
            <option value="">Any type</option>
            {PROPERTY_TYPES.filter((t) => t !== "land").map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </label>
        <label className={cn("col-span-1 bg-white px-2 pt-2", purpose === "land" && "col-span-2 md:col-span-1")}>
          <span className="block px-3 text-[0.6875rem] font-bold uppercase tracking-wider text-ink-600">Max price</span>
          <select name="maxPrice" defaultValue="" className={selectCls} key={purpose}>
            <option value="">No max</option>
            {prices.map((p) => (
              <option key={p} value={p}>
                {fmt(p)}
                {purpose === "rent" ? " / yr" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className={cn("col-span-2 bg-white px-2 pt-2 md:col-span-1", purpose === "land" && "hidden md:block md:opacity-40")}>
          <span className="block px-3 text-[0.6875rem] font-bold uppercase tracking-wider text-ink-600">Beds</span>
          <select name="beds" defaultValue="" className={selectCls} disabled={purpose === "land"}>
            <option value="">Any</option>
            {[1, 2, 3, 4, 5].map((b) => (
              <option key={b} value={b}>
                {b}+
              </option>
            ))}
          </select>
        </label>
        <div className="col-span-2 bg-white p-2 md:col-span-1">
          <button type="submit" className="inline-flex h-full min-h-13 w-full items-center justify-center gap-2 rounded-[11px] bg-ink-950 px-6 font-semibold text-paper transition-colors hover:bg-ink-800">
            <Search aria-hidden className="size-4.5" />
            Search
          </button>
        </div>
      </div>
    </form>
  );
}
