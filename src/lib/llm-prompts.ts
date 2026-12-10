import type { Channel } from "@/lib/outreach";

/**
 * Prompts for the in-app AI writer (GPT-6 Luna). It only WRITES from evidence that Claude
 * researched and staff loaded (owner, 2026-12-09); it never researches, verifies or decides.
 * Data minimisation (NDPA): the model gets property facts and a first name, never an email
 * address or phone number.
 */
export interface Prompt { instructions: string; input: string; maxOutputTokens: number }

export interface LeadFacts {
  title: string;
  area?: string | null;
  city?: string | null;
  kind?: string | null;
  bedrooms?: number | null;
  purpose?: "buy" | "rent";
  price_ngn?: number | null;
  title_type?: string | null;
  signals?: string[];
  source_url: string;
  found_at: string;
  contact_first_name?: string | null;
}

const VOICE = `You write for Therizo, Nigeria's verified-only property platform (Abuja first). Plain, warm, respectful British English. Short sentences. No hype, no pressure, no exclamation marks, no emojis.
Use ONLY the facts given. Never invent prices, dates, buyers, offers or promises. Never ask for money, documents or bank details. Never claim Therizo has inspected or verified the property.`;

const facts = (l: LeadFacts) => [
  `Property: ${l.title}`,
  l.area || l.city ? `Where: ${[l.area, l.city].filter(Boolean).join(", ")}` : null,
  l.kind ? `Type: ${l.kind}${l.bedrooms ? `, ${l.bedrooms} bedrooms` : ""}` : null,
  l.price_ngn ? `Published price: ₦${l.price_ngn.toLocaleString("en-NG")}${l.purpose === "rent" ? " per year" : ""}` : null,
  l.title_type ? `Title stated: ${l.title_type}` : null,
  l.signals?.length ? `Signals in the public listing: ${l.signals.join(", ")}` : null,
  `Where we saw it: ${l.source_url} (found ${l.found_at.slice(0, 10)})`,
  `Contact's first name: ${l.contact_first_name || "not known (use a neutral greeting)"}`,
].filter(Boolean).join("\n");

export function outreachDraftPrompt(l: LeadFacts, channel: Channel): Prompt {
  const shape = channel === "email"
    ? `Write an email. First line: "Subject: " and a subject under 60 characters. Then a blank line and a body of 90–150 words.`
    : `Write one ${channel === "sms" ? "SMS" : "WhatsApp message"} of at most 280 characters. No subject.`;
  return {
    instructions: `${VOICE}
Task: a first message to the owner or agent of a property they advertised publicly. Say who we are (Therizo), where we saw their property, and offer two options: (1) list it free of charge on Therizo once it passes our title and inspection checks, or (2) talk to us if they would consider selling to Therizo directly. Make clear it is their choice and nothing happens without their agreement. Ask one simple question they can answer with a reply.
${shape}
Do NOT add an unsubscribe or STOP line: the system adds it.`,
    input: facts(l),
    maxOutputTokens: channel === "email" ? 400 : 160,
  };
}

export function leadSummaryPrompt(l: LeadFacts & { description?: string | null }): Prompt {
  return {
    instructions: `${VOICE}
Task: summarise this lead for Therizo staff in 2–3 sentences: what it is, why it might be an opportunity, and what must be checked first (title, price against the area, condition). Facts only; say "not stated" where something is missing.`,
    input: `${facts(l)}${l.description ? `\nPublic description (may be inaccurate): ${l.description.slice(0, 1500)}` : ""}`,
    maxOutputTokens: 200,
  };
}

export const REPLY_CLASSES = ["interested", "not_interested", "opt_out", "question", "other"] as const;
export type ReplyClass = (typeof REPLY_CLASSES)[number];

export function replyClassificationPrompt(reply: string): Prompt {
  return {
    instructions: `Classify a reply to a message from Therizo, a property platform. Answer with exactly one word from: ${REPLY_CLASSES.join(", ")}.
opt_out = they ask not to be contacted again in any words (stop, remove me, unsubscribe, don't message me). When unsure between opt_out and anything else, answer opt_out.`,
    input: reply.slice(0, 2000),
    maxOutputTokens: 5,
  };
}

/** Reads the model's one-word answer; anything unexpected becomes "other". */
export function parseReplyClass(text: string): ReplyClass {
  const w = text.trim().toLowerCase().replace(/[^a-z_]/g, "");
  return (REPLY_CLASSES as readonly string[]).includes(w) ? (w as ReplyClass) : "other";
}

/** Splits an email draft into subject and body. */
export function splitEmailDraft(text: string): { subject: string | null; body: string } {
  const m = text.trim().match(/^subject:\s*(.+)\n+([\s\S]*)$/i);
  return m ? { subject: m[1]!.trim().slice(0, 120), body: m[2]!.trim() } : { subject: null, body: text.trim() };
}
