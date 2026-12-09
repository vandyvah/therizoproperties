import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentProvider, VerifiedTransaction, WebhookEvent } from "./provider";

const API = "https://api.paystack.co";

/** HMAC-SHA512 of the raw body with the secret key, compared in constant time. */
export function paystackSignatureValid(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !secret) return false;
  const expected = createHmac("sha512", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signature, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Paystack has no event id; the event type + transaction id + status is unique per real event. */
export function paystackEventId(body: { event?: string; data?: { id?: number | string; reference?: string; status?: string } }): string {
  const d = body.data ?? {};
  return `${body.event ?? "unknown"}:${d.id ?? d.reference ?? "?"}:${d.status ?? ""}`;
}

export function paystack(secret = process.env.PAYSTACK_SECRET_KEY ?? ""): PaymentProvider {
  const call = async <T>(path: string, init?: RequestInit): Promise<T> => {
    if (!secret) throw new Error("PAYSTACK_SECRET_KEY is not set");
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
      cache: "no-store",
    });
    const json = (await res.json()) as { status: boolean; message: string; data: T };
    if (!res.ok || !json.status) throw new Error(`Paystack: ${json.message ?? res.status}`);
    return json.data;
  };

  return {
    name: "paystack",
    async initialize({ reference, amountKobo, email, callbackUrl, metadata }) {
      const data = await call<{ authorization_url: string }>("/transaction/initialize", {
        method: "POST",
        body: JSON.stringify({ reference, amount: amountKobo, email, currency: "NGN", callback_url: callbackUrl, metadata }),
      });
      return { authorizationUrl: data.authorization_url };
    },
    async verify(reference): Promise<VerifiedTransaction> {
      const d = await call<{ reference: string; status: string; amount: number; currency: string; channel?: string; paid_at?: string }>(
        `/transaction/verify/${encodeURIComponent(reference)}`,
      );
      const status = (["success", "failed", "abandoned", "reversed"].includes(d.status) ? d.status : "failed") as VerifiedTransaction["status"];
      return { reference: d.reference, status, amountKobo: d.amount, currency: d.currency, channel: d.channel, paidAt: d.paid_at, raw: d };
    },
    parseWebhook(rawBody, signature): WebhookEvent | null {
      if (!paystackSignatureValid(rawBody, signature, secret)) return null;
      try {
        const body = JSON.parse(rawBody);
        return { id: paystackEventId(body), type: String(body.event ?? ""), reference: body.data?.reference, raw: body };
      } catch {
        return null;
      }
    },
  };
}
