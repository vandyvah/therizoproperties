"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

interface TurnstileApi { render: (el: HTMLElement, opts: Record<string, unknown>) => string; remove: (id: string) => void }
declare global { interface Window { turnstile?: TurnstileApi } }

/**
 * Cloudflare Turnstile widget. Adds a hidden "cf-turnstile-response" field to the form.
 * Rendered explicitly, so it also works in forms that appear after the page loads
 * (dialogs, tabs). Renders nothing until the site key is set.
 */
export function Turnstile() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!siteKey) return;
    let id: string | undefined;
    let tries = 0;
    const timer = window.setInterval(() => {
      if (window.turnstile && box.current) {
        window.clearInterval(timer);
        id = window.turnstile.render(box.current, { sitekey: siteKey, theme: "light", size: "flexible" });
      } else if (++tries > 100) window.clearInterval(timer);
    }, 100);
    return () => {
      window.clearInterval(timer);
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, [siteKey]);
  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" />
      <div ref={box} className="min-h-[65px]" />
    </>
  );
}
