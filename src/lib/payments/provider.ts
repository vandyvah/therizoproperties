/** Payment providers sit behind this interface so a second one (e.g. Flutterwave) can be added later. */
export interface InitializeInput {
  reference: string;
  amountKobo: number;
  email: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}

export interface VerifiedTransaction {
  reference: string;
  status: "success" | "failed" | "abandoned" | "reversed";
  amountKobo: number;
  currency: string;
  channel?: string;
  paidAt?: string;
  raw: unknown;
}

export interface WebhookEvent {
  id: string;
  type: string;
  reference?: string;
  raw: unknown;
}

export interface PaymentProvider {
  name: string;
  initialize(input: InitializeInput): Promise<{ authorizationUrl: string }>;
  verify(reference: string): Promise<VerifiedTransaction>;
  /** Returns the parsed event only if the signature is valid; otherwise null. */
  parseWebhook(rawBody: string, signature: string | null): WebhookEvent | null;
}
