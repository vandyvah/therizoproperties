"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, LayoutGrid, X } from "lucide-react";
import type { Photo } from "@/lib/types";

/**
 * Desktop: one large photo plus four. Mobile: swipeable scroll-snap strip.
 * Both open a full-screen lightbox with keyboard arrows.
 */
export function Gallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [mobileIndex, setMobileIndex] = useState(0);
  const strip = useRef<HTMLDivElement>(null);

  const show = (i: number) => {
    setIndex(i);
    setOpen(true);
  };
  const step = useCallback((d: number) => setIndex((i) => (i + d + photos.length) % photos.length), [photos.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step]);

  const onScroll = () => {
    const el = strip.current;
    if (el) setMobileIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const current = photos[index]!;

  return (
    <>
      {/* Mobile strip */}
      <div className="relative -mx-5 sm:hidden">
        <div ref={strip} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
          {photos.map((p, i) => (
            <button key={p.src} type="button" onClick={() => show(i)} className="relative aspect-[4/3] w-full shrink-0 snap-center" aria-label={`Open photo ${i + 1} of ${photos.length}`}>
              <Image src={p.src} alt={p.alt} fill sizes="100vw" className="object-cover" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} />
            </button>
          ))}
        </div>
        <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-ink-950/75 px-2.5 py-1 text-xs font-semibold text-paper">
          {mobileIndex + 1} / {photos.length}
        </span>
      </div>

      {/* Desktop mosaic */}
      <div className="relative hidden h-[440px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-[18px] sm:grid lg:h-[520px]">
        {photos.slice(0, 5).map((p, i) => (
          <button
            key={p.src}
            type="button"
            onClick={() => show(i)}
            className={`group relative overflow-hidden bg-stone-200 ${i === 0 ? "col-span-2 row-span-2" : ""} ${photos.length < 5 && i === photos.length - 1 && i > 0 ? "col-span-2" : ""}`}
            aria-label={`Open photo ${i + 1} of ${photos.length}`}
          >
            <Image src={p.src} alt={p.alt} fill sizes={i === 0 ? "(min-width: 1240px) 620px, 50vw" : "(min-width: 1240px) 310px, 25vw"} className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} />
          </button>
        ))}
        <button type="button" onClick={() => show(0)} className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-paper/95 px-4 py-2 text-sm font-semibold text-ink-950 shadow-md hover:bg-white">
          <LayoutGrid className="size-4" aria-hidden /> All {photos.length} photos
        </button>
      </div>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink-950/95" />
          <Dialog.Content className="fixed inset-0 z-50 flex flex-col outline-none">
            <div className="flex items-center justify-between px-5 py-4 text-paper">
              <Dialog.Title className="text-sm font-medium">
                {index + 1} / {photos.length} <span className="sr-only">— {title}</span>
              </Dialog.Title>
              <Dialog.Close className="inline-flex size-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close photos">
                <X className="size-5" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">{current.alt}</Dialog.Description>
            <div className="relative flex-1">
              <Image src={current.src} alt={current.alt} fill sizes="100vw" className="object-contain" />
              <button type="button" onClick={() => step(-1)} className="absolute left-3 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-paper hover:bg-white/20" aria-label="Previous photo">
                <ChevronLeft className="size-6" />
              </button>
              <button type="button" onClick={() => step(1)} className="absolute right-3 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-paper hover:bg-white/20" aria-label="Next photo">
                <ChevronRight className="size-6" />
              </button>
            </div>
            <p className="px-5 py-4 text-center text-xs text-ink-200">
              {current.alt}
              {current.credit && <span className="text-ink-400"> · Photo: {current.credit}</span>}
            </p>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
