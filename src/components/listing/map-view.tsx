"use client";

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MapLibreMap } from "maplibre-gl";

export interface MapPin {
  id: string;
  lat: number;
  lng: number;
  label: string;
  title: string;
  href?: string;
  verified?: boolean;
}

const STYLE = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/positron";

/**
 * MapLibre map with price-pill markers. This module (≈200 kB) is only ever
 * loaded through next/dynamic, when the visitor asks for the map or scrolls
 * one into view.
 */
export default function MapView({ pins, zoom = 12, className, interactive = true }: { pins: MapPin[]; zoom?: number; className?: string; interactive?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let map: MapLibreMap | undefined;
    let observer: ResizeObserver | undefined;
    let cancelled = false;
    (async () => {
      try {
        const maplibre = await import("maplibre-gl");
        // Worker copied to public/ by scripts/copy-maplibre-worker.mjs (predev/prebuild).
        maplibre.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${maplibre.getVersion()}`);
        if (cancelled || !ref.current || pins.length === 0) return;
        const m = new maplibre.Map({
          container: ref.current,
          style: STYLE,
          center: [pins[0]!.lng, pins[0]!.lat],
          zoom,
          attributionControl: { compact: true },
          cooperativeGestures: true,
          interactive,
        });
        map = m;
        if (interactive) m.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
        for (const p of pins) {
          const el = document.createElement(p.href ? "a" : "div");
          if (p.href) (el as HTMLAnchorElement).href = p.href;
          el.className =
            "block rounded-full bg-ink-950 px-2.5 py-1 text-xs font-bold text-white shadow-lg ring-2 ring-white transition-transform hover:scale-110 hover:bg-verified-700 focus-visible:scale-110";
          el.textContent = p.label;
          el.title = p.title;
          el.setAttribute("aria-label", `${p.title}, ${p.label}`);
          new maplibre.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(m);
        }
        const fit = () => {
          if (pins.length < 2) return;
          const b = new maplibre.LngLatBounds();
          pins.forEach((p) => b.extend([p.lng, p.lat]));
          m.fitBounds(b, { padding: 60, maxZoom: 14, duration: 0 });
        };
        fit();
        // The container can change size after the map starts (late CSS, layout shifts):
        // resize the canvas and refit so every pin stays in view.
        observer = new ResizeObserver(() => {
          m.resize();
          fit();
        });
        observer.observe(ref.current);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      observer?.disconnect();
      map?.remove();
    };
  }, [pins, zoom, interactive]);

  if (failed) {
    return <div className={className + " flex items-center justify-center bg-stone-100 text-sm text-ink-600"}>The map couldn&apos;t load. Check your connection and try again.</div>;
  }
  return <div ref={ref} className={className} role="region" aria-label="Map of property locations" />;
}
