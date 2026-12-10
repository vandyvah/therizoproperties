import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { Prompt } from "@/lib/llm-prompts";

/**
 * The in-app AI writer: OpenAI Responses API, model from AI_MODEL (GPT-6 Luna by owner
 * decision, 2026-12-09). Server only; the key never reaches the browser. Every call is
 * logged to llm_calls with tokens and cost, and calls stop for the day once the spend cap
 * in Settings (llm_daily_cap_usd) is reached. It writes; it never researches or verifies.
 */
export type Purpose = "outreach_draft" | "lead_summary" | "reply_classification";
export type WriteResult = { ok: true; text: string; callId: string } | { ok: false; message: string };

const MODEL = () => process.env.AI_MODEL || "gpt-6-luna";
/** US dollars per million tokens; override with AI_PRICE_INPUT / AI_PRICE_OUTPUT if the price changes. */
const PRICE_IN = () => Number(process.env.AI_PRICE_INPUT ?? 0.1);
const PRICE_OUT = () => Number(process.env.AI_PRICE_OUTPUT ?? 0.5);

export const aiConfigured = () => Boolean(process.env.OPENAI_API_KEY);

interface ResponsesApiReply {
  output?: { type: string; content?: { type: string; text?: string }[] }[];
  output_text?: string;
  usage?: { input_tokens?: number; output_tokens?: number };
  error?: { message?: string };
}

export function readOutputText(r: ResponsesApiReply): string {
  if (typeof r.output_text === "string") return r.output_text;
  return (r.output ?? [])
    .filter((o) => o.type === "message")
    .flatMap((o) => o.content ?? [])
    .filter((c) => c.type === "output_text" && c.text)
    .map((c) => c.text)
    .join("")
    .trim();
}

export async function writeWithAi(purpose: Purpose, prompt: Prompt, meta: { relatedId?: string; userId?: string } = {}): Promise<WriteResult> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return { ok: false, message: "The AI writer isn't connected yet (OPENAI_API_KEY). Write this one by hand." };
  const db = supabaseAdmin();

  const [{ data: spent }, { data: cap }] = await Promise.all([
    db.rpc("llm_spend_today"),
    db.from("settings").select("value").eq("key", "llm_daily_cap_usd").maybeSingle(),
  ]);
  const capUsd = Number(cap?.value ?? 1);
  if (Number(spent ?? 0) >= capUsd) return { ok: false, message: `Today's AI spend cap ($${capUsd}) is reached. It resets at midnight Lagos time, or raise it in Settings.` };

  const log = async (row: { ok: boolean; input_tokens?: number; output_tokens?: number; error?: string }) => {
    const cost = ((row.input_tokens ?? 0) * PRICE_IN() + (row.output_tokens ?? 0) * PRICE_OUT()) / 1_000_000;
    const { data } = await db.from("llm_calls").insert({
      purpose, model: MODEL(), ok: row.ok, input_tokens: row.input_tokens ?? 0, output_tokens: row.output_tokens ?? 0,
      cost_usd: cost, error: row.error ?? null, related_id: meta.relatedId ?? null, created_by: meta.userId ?? null,
    }).select("id").single();
    return data?.id as string | undefined;
  };

  try {
    const res = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL(), instructions: prompt.instructions, input: prompt.input, max_output_tokens: prompt.maxOutputTokens, store: false }),
      signal: AbortSignal.timeout(30_000),
    });
    const body = (await res.json().catch(() => ({}))) as ResponsesApiReply;
    const usage = { input_tokens: body.usage?.input_tokens, output_tokens: body.usage?.output_tokens };
    if (!res.ok) {
      await log({ ok: false, ...usage, error: body.error?.message ?? `HTTP ${res.status}` });
      return { ok: false, message: `The AI writer failed: ${body.error?.message ?? res.status}` };
    }
    const text = readOutputText(body);
    const callId = await log({ ok: Boolean(text), ...usage, error: text ? undefined : "empty reply" });
    if (!text) return { ok: false, message: "The AI writer returned nothing. Try again or write it by hand." };
    return { ok: true, text, callId: callId ?? "" };
  } catch (e) {
    await log({ ok: false, error: String(e) });
    return { ok: false, message: "The AI writer didn't answer in time. Try again or write it by hand." };
  }
}
