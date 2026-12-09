"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DISPLAY_CURRENCIES, formatConverted, isDisplayCurrency, type DisplayCurrency, type RateTable } from "@/lib/currency";
import { formatNgn, formatNgnCompact } from "@/lib/format";
import { cn } from "@/lib/cn";

const STORAGE_KEY = "therizo:currency";

type Ctx = { currency: DisplayCurrency; setCurrency: (c: DisplayCurrency) => void; rates: RateTable };
const CurrencyContext = createContext<Ctx | null>(null);

export function CurrencyProvider({ rates, children }: { rates: RateTable; children: ReactNode }) {
  const [currency, setState] = useState<DisplayCurrency>("NGN");

  useEffect(() => {
    // Restore the visitor's choice after hydration (server always renders naira).
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isDisplayCurrency(saved) && saved !== "NGN") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off restore from storage
      setState(saved);
    }
  }, []);

  const setCurrency = (c: DisplayCurrency) => {
    setState(c);
    window.localStorage.setItem(STORAGE_KEY, c);
  };

  return <CurrencyContext.Provider value={{ currency, setCurrency, rates }}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency outside CurrencyProvider");
  return ctx;
}

export function CurrencySwitcher({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <label className={cn("relative inline-flex items-center", className)}>
      <span className="sr-only">Also show prices in</span>
      <select
        value={currency}
        onChange={(e) => isDisplayCurrency(e.target.value) && setCurrency(e.target.value)}
        className={cn(
          "h-9 cursor-pointer appearance-none rounded-full border bg-transparent pl-3 pr-7 text-xs font-semibold tracking-wide",
          onDark ? "border-white/25 text-paper" : "border-stone-300 text-ink-800 hover:border-ink-600",
        )}
      >
        {DISPLAY_CURRENCIES.map((c) => (
          <option key={c} value={c} className="text-ink-950">
            {c === "NGN" ? "₦ NGN" : `₦ + ${c}`}
          </option>
        ))}
      </select>
      <svg aria-hidden viewBox="0 0 12 12" className="pointer-events-none absolute right-2.5 size-2.5 opacity-70">
        <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </label>
  );
}

/** Naira always; an indicative foreign figure when the visitor picked one. */
export function Price({
  amountNgn,
  suffix = "",
  compact = false,
  className,
  convertedClassName,
}: {
  amountNgn: number;
  suffix?: string;
  compact?: boolean;
  className?: string;
  convertedClassName?: string;
}) {
  const { currency, rates } = useCurrency();
  return (
    <span className={className}>
      <span>
        {compact ? formatNgnCompact(amountNgn) : formatNgn(amountNgn)}
        {suffix && <span className="text-[0.8em] font-normal opacity-75">{suffix}</span>}
      </span>
      {currency !== "NGN" && (
        <span className={cn("block text-[0.8125rem] font-medium opacity-70", convertedClassName)} title={`Indicative, at admin-set rate updated ${rates.updatedAt}`}>
          {formatConverted(amountNgn, currency, rates, compact)}
        </span>
      )}
    </span>
  );
}
