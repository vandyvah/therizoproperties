"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { useState } from "react";
import { Menu, X, Phone, Mail } from "lucide-react";
import { MAIN_NAV, SITE, whatsappLink } from "@/lib/site";
import { WhatsAppIcon } from "@/components/icons";
import { CurrencySwitcher } from "@/components/currency";

const SECONDARY = [
  { href: "/therizo-owned", label: "Therizo Owned" },
  { href: "/areas", label: "Area guides" },
  { href: "/diaspora", label: "Buying from abroad" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/account", label: "Sign in" },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="inline-flex size-10 items-center justify-center rounded-full text-ink-950 hover:bg-stone-100 lg:hidden" aria-label="Open menu">
        <Menu className="size-5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink-950/40 backdrop-blur-sm data-[state=open]:animate-[fade_.2s_ease]" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-paper shadow-2xl outline-none data-[state=open]:animate-[slidein_.3s_var(--ease-out-soft)]">
          <div className="flex h-16 items-center justify-between border-b hairline px-5">
            <Dialog.Title className="font-display text-2xl">Menu</Dialog.Title>
            <Dialog.Close className="inline-flex size-10 items-center justify-center rounded-full hover:bg-stone-100" aria-label="Close menu">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Site navigation</Dialog.Description>
          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-6">
            <ul className="space-y-1">
              {MAIN_NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={() => setOpen(false)} className="block py-2.5 font-display text-[1.75rem] leading-tight text-ink-950">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-3 border-t hairline pt-6">
              {SECONDARY.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={() => setOpen(false)} className="text-[0.9375rem] font-medium text-ink-700">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center justify-between border-t hairline pt-6">
              <span className="text-sm text-ink-600">Also show prices in</span>
              <CurrencySwitcher />
            </div>
          </nav>
          <div className="grid gap-2 border-t hairline p-5">
            <a href={whatsappLink("Hello Therizo")} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-verified-700 font-semibold text-white">
              <WhatsAppIcon className="size-5" /> Chat on WhatsApp
            </a>
            <div className="grid grid-cols-2 gap-2">
              <a href={`tel:${SITE.phoneE164}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-stone-300 text-sm font-semibold">
                <Phone className="size-4" /> Call
              </a>
              <a href={`mailto:${SITE.email}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-stone-300 text-sm font-semibold">
                <Mail className="size-4" /> Email
              </a>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
