import type { SVGProps } from "react";

export function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.07.9.92-2.98-.2-.31a8.2 8.2 0 1 1 6.85 3.72Zm4.5-6.13c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.12-.17.25-.64.8-.78.96-.14.17-.29.19-.53.06-.25-.12-1.04-.38-1.98-1.22a7.4 7.4 0 0 1-1.37-1.7c-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.57.12.16 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.6.19 1.14.16 1.56.1.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.17-.47-.29Z" />
    </svg>
  );
}

/**
 * Therizo mark: an arched doorway (ink, brass keyline) holding a classical facade (pediment,
 * entablature, column) that forms the T. Same drawing as public/brand/therizo-mark.svg.
 * `onDark` swaps the arch to paper for dark backgrounds.
 */
export function TherizoMark({ onDark = false, ...props }: SVGProps<SVGSVGElement> & { onDark?: boolean }) {
  const body = onDark ? "var(--color-paper)" : "var(--color-ink-950)";
  const stem = onDark ? "var(--color-ink-950)" : "var(--color-paper)";
  const brass = "var(--color-brass-500)";
  return (
    <svg viewBox="10 10 80 106" aria-hidden {...props}>
      <path d="M10 116V50a40 40 0 0 1 80 0v66Z" fill={body} />
      <path d="M16.5 109.5V50a33.5 33.5 0 0 1 67 0v59.5Z" fill="none" stroke={brass} strokeWidth="1.6" />
      <path d="M27 58 50 42l23 16Z" fill={brass} />
      <path d="M35.2 55 50 45.4 64.8 55Z" fill={body} />
      <path d="M26 61h48v7H26zM45.5 66h9v31h-9zM37 96h26v4H37z" fill={stem} />
    </svg>
  );
}
