import { ShieldCheck, KeyRound } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Badge({ children, className, tone = "neutral" }: { children: ReactNode; className?: string; tone?: "neutral" | "dark" | "outline" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none",
        tone === "neutral" && "bg-stone-100 text-ink-800",
        tone === "dark" && "bg-ink-950/85 text-paper backdrop-blur",
        tone === "outline" && "border border-stone-300 text-ink-700",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** The brand's most important mark. Only shown on listings that passed verification. */
export function VerifiedBadge({ className, size = "md", onDark = false }: { className?: string; size?: "sm" | "md"; onDark?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold leading-none",
        size === "sm" ? "px-2 py-1 text-[0.6875rem]" : "px-2.5 py-1.5 text-xs",
        onDark ? "bg-white/95 text-verified-800 shadow-sm" : "bg-verified-50 text-verified-800 ring-1 ring-verified-100",
        className,
      )}
    >
      <ShieldCheck aria-hidden className={size === "sm" ? "size-3.5" : "size-4"} strokeWidth={2.25} />
      Verified
    </span>
  );
}

export function OwnedBadge({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold leading-none",
        onDark ? "bg-brass-100/95 text-brass-700 shadow-sm" : "bg-brass-100 text-brass-700",
        className,
      )}
    >
      <KeyRound aria-hidden className="size-3.5" strokeWidth={2.25} />
      Therizo Owned
    </span>
  );
}

/** Phase 1 marker on every sample record so nothing is mistaken for a real listing. */
export function SampleTag({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border border-dashed border-ink-400 bg-paper/90 px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-ink-600", className)}>
      Sample
    </span>
  );
}
