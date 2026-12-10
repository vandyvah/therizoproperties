import { jobAuthorised } from "@/lib/jobs";
import { sendQueued } from "@/lib/outreach-send";

/**
 * Every 15 minutes (pg_cron): send queued outreach within the limits in Settings
 * (pause switch, per-channel auto-send, daily caps, quiet hours in Lagos time).
 * A channel that is held reports why, so the Command Center can show it.
 */
export async function POST(request: Request) {
  if (!jobAuthorised(request)) return new Response("forbidden", { status: 403 });
  const result = await sendQueued();
  return Response.json(result);
}
