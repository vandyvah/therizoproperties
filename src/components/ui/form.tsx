import type { ComponentProps, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-[var(--radius-control)] border border-stone-300 bg-white px-3.5 text-[0.9375rem] text-ink-950 placeholder:text-ink-400 transition-colors hover:border-stone-500 focus:border-verified-700 focus:outline-none focus:ring-2 focus:ring-verified-100 disabled:bg-stone-100 aria-[invalid=true]:border-danger-700";

export function Field({ label, htmlFor, hint, error, children, className, optional }: { label: string; htmlFor: string; hint?: string; error?: string; children: ReactNode; className?: string; optional?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink-900">
        {label}
        {optional && <span className="ml-1 font-normal text-ink-600">(optional)</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-ink-600">{hint}</p>}
      {error && (
        <p className="text-xs font-medium text-danger-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-28 py-3 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(control, "h-11 appearance-none pr-10", className)} {...props}>
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-600" />
    </div>
  );
}

export function Checkbox({ label, className, ...props }: { label: ReactNode } & ComponentProps<"input">) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink-800", className)}>
      <input type="checkbox" className="mt-0.5 size-4.5 shrink-0 cursor-pointer rounded border-stone-300 accent-verified-700" {...props} />
      <span>{label}</span>
    </label>
  );
}
