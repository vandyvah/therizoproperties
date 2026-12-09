import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "verified" | "secondary" | "ghost" | "inverse" | "link";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background-color,color,border-color,box-shadow,transform] duration-200 ease-[var(--ease-out-soft)] disabled:pointer-events-none disabled:opacity-50 active:translate-y-px";

const variants: Record<Variant, string> = {
  primary: "bg-ink-950 text-paper hover:bg-ink-800 shadow-[0_1px_0_rgb(255_255_255/0.08)_inset]",
  verified: "bg-verified-700 text-white hover:bg-verified-800",
  secondary: "border border-stone-300 bg-white/70 text-ink-950 hover:border-ink-950 hover:bg-white",
  ghost: "text-ink-900 hover:bg-stone-100",
  inverse: "bg-paper text-ink-950 hover:bg-white",
  link: "text-verified-700 underline-offset-4 hover:underline px-0! h-auto!",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm rounded-[9px]",
  md: "h-11 px-5 text-[0.9375rem] rounded-[var(--radius-control)]",
  lg: "h-13 px-7 text-base rounded-[12px]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type CommonProps = { variant?: Variant; size?: Size; className?: string; children: ReactNode };

export function Button({ variant, size, className, ...rest }: CommonProps & ComponentProps<"button">) {
  return <button className={buttonClass(variant, size, className)} {...rest} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  href,
  external,
  ...rest
}: CommonProps & { href: string; external?: boolean } & Omit<ComponentProps<"a">, "href">) {
  if (external || href.startsWith("http") || href.startsWith("tel:") || href.startsWith("mailto:")) {
    return (
      <a
        href={href}
        className={buttonClass(variant, size, className)}
        {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...rest}
      />
    );
  }
  return <Link href={href} className={buttonClass(variant, size, className)} {...rest} />;
}
