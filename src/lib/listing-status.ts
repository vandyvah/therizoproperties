/** What each listing status means to a lister, in plain words. */
export const STATUS_INFO: Record<string, { label: string; tone: "neutral" | "info" | "good" | "warn" | "bad"; next: string }> = {
  draft: { label: "Draft", tone: "neutral", next: "Add photos and documents, then submit it for verification." },
  submitted: { label: "Submitted", tone: "info", next: "Pay the verification fee and we'll start checking it." },
  in_verification: { label: "Being verified", tone: "info", next: "Our team is checking the title, the registry and the property. We'll email you." },
  approved: { label: "Verified, not live", tone: "warn", next: "Choose a listing period to put it live." },
  live: { label: "Live", tone: "good", next: "Buyers can see it now." },
  expired: { label: "Expired", tone: "warn", next: "Renew to put it back live." },
  rejected: { label: "Not approved", tone: "bad", next: "See the reason below. You can fix it and resubmit." },
  withdrawn: { label: "Withdrawn", tone: "neutral", next: "Hidden from buyers. Move it back to draft to edit it." },
  sold: { label: "Sold / let", tone: "neutral", next: "Closed." },
};

export const TONE_CLASS = {
  neutral: "bg-stone-100 text-ink-800",
  info: "bg-ink-950/5 text-ink-900",
  good: "bg-verified-50 text-verified-800",
  warn: "bg-brass-100 text-brass-700",
  bad: "bg-danger-50 text-danger-700",
} as const;
