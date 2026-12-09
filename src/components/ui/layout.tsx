import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Container({ children, className, size = "default" }: { children: ReactNode; className?: string; size?: "default" | "narrow" | "wide" }) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-5 sm:px-8",
        size === "default" && "max-w-[1240px]",
        size === "narrow" && "max-w-[760px]",
        size === "wide" && "max-w-[1440px]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Section({ children, className, tone = "paper", id }: { children: ReactNode; className?: string; tone?: "paper" | "stone" | "ink" | "white"; id?: string }) {
  return (
    <section
      id={id}
      className={cn(
        "py-16 sm:py-24",
        tone === "stone" && "bg-stone-100",
        tone === "ink" && "bg-ink-950 text-paper",
        tone === "white" && "bg-white",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  intro,
  action,
  className,
  onDark = false,
  as: H = "h2",
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  action?: ReactNode;
  className?: string;
  onDark?: boolean;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("mb-10 flex flex-col gap-6 sm:mb-14 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className={cn("t-eyebrow mb-4", onDark ? "text-brass-500" : "text-verified-700")}>{eyebrow}</p>}
        <H className={cn(H === "h1" ? "t-display-lg" : "t-display-md", onDark ? "text-paper" : "text-ink-950")}>{title}</H>
        {intro && <div className={cn("t-lead mt-4", onDark ? "text-ink-200" : "text-ink-600")}>{intro}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Page header used by content pages. */
export function PageHero({ eyebrow, title, intro, children }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="border-b hairline bg-stone-100/60">
      <Container className="py-14 sm:py-20">
        {eyebrow && <p className="t-eyebrow mb-4 text-verified-700">{eyebrow}</p>}
        <h1 className="t-display-lg max-w-3xl text-ink-950">{title}</h1>
        {intro && <div className="t-lead mt-5 max-w-2xl text-ink-600">{intro}</div>}
        {children}
      </Container>
    </header>
  );
}
