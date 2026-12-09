"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { MapPin as MapPinIcon } from "lucide-react";
import type { MapPin } from "./map-view";

const MapView = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-stone-200" />,
});

/** Shows a light placeholder until the map scrolls into view, then loads MapLibre. */
export function LazyMap({ pins, zoom, className, caption }: { pins: MapPin[]; zoom?: number; className?: string; caption?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {visible ? (
        <MapView pins={pins} zoom={zoom} className="h-full w-full" />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-stone-100 text-sm text-ink-600">
          <MapPinIcon className="size-5" aria-hidden />
          {caption ?? "Map loads as you scroll"}
        </div>
      )}
    </div>
  );
}

export function MapNow({ pins, className }: { pins: MapPin[]; className?: string }) {
  return <MapView pins={pins} className={className} />;
}
