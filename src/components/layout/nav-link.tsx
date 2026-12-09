"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function NavLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative rounded-full px-3.5 py-2 text-[0.9375rem] font-medium text-ink-700 transition-colors hover:text-ink-950",
        "after:absolute after:inset-x-3.5 after:-bottom-px after:h-px after:origin-left after:scale-x-0 after:bg-ink-950 after:transition-transform after:duration-300 hover:after:scale-x-100",
        active && "text-ink-950 after:scale-x-100",
        className,
      )}
    >
      {children}
    </Link>
  );
}
