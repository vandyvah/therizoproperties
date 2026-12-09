import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { breadcrumbSchema } from "@/lib/seo";
import { JsonLd } from "./json-ld";
import { cn } from "@/lib/cn";

export function Breadcrumbs({ items, className }: { items: { name: string; path: string }[]; className?: string }) {
  return (
    <>
      <JsonLd data={breadcrumbSchema(items)} />
      <nav aria-label="Breadcrumb" className={cn("text-[0.8125rem] text-ink-600", className)}>
        <ol className="flex flex-wrap items-center gap-1.5">
          {items.map((it, i) => (
            <li key={it.path} className="inline-flex items-center gap-1.5">
              {i > 0 && <ChevronRight aria-hidden className="size-3.5 text-ink-400" />}
              {i === items.length - 1 ? (
                <span aria-current="page" className="text-ink-900">{it.name}</span>
              ) : (
                <Link href={it.path} className="hover:text-ink-950 hover:underline hover:underline-offset-4">{it.name}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
