import { STATUS_INFO, TONE_CLASS } from "@/lib/listing-status";
import { cn } from "@/lib/cn";

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const info = STATUS_INFO[status] ?? STATUS_INFO.draft!;
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", TONE_CLASS[info.tone], className)}>{info.label}</span>;
}
