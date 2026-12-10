import { createHash } from "node:crypto";
import type { DatabaseClient } from "@saas-lead/database";
import type { TenantContext } from "@saas-lead/database";

export interface SendMessageInput {
  phoneNumberId: string;
  to: string;
  content: string;
  idempotencyKey: string;
}

export interface SendMessageResult {
  messageId: string;
  status: "SENT" | "FAILED";
  error?: string;
}

export class MetaCloudProvider {
  constructor(
    private readonly database: DatabaseClient,
    private readonly accessToken: string,
    private readonly graphVersion: string = "v25.0",
    private readonly fetcher: (url: string, init?: RequestInit) => Promise<Response> = fetch,
  ) {
    if (!graphVersion || graphVersion.includes("SET_")) throw new Error("A pinned Meta Graph API version is required");
  }

  async send(input: SendMessageInput): Promise<SendMessageResult> {
    const data = await this.request<{ messages?: Array<{ id: string }> }>(`${input.phoneNumberId}/messages`, {
      method: "POST",
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: input.to,
        type: "text",
        text: { body: input.content },
        ...(input.idempotencyKey ? { idempotency_key: createHash("sha256").update(input.idempotencyKey).digest("hex").slice(0, 32) } : {}),
      }),
    });
    const messageId = data.messages?.[0]?.id;
    if (!messageId) throw new Error("Meta response did not include a message id");
    return { messageId, status: "SENT" };
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await this.fetcher(`https://graph.facebook.com/${this.graphVersion}/${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${this.accessToken}`, "Content-Type": "application/json", ...init.headers },
    });
    if (!response.ok) throw new Error(`Meta Graph API request failed (${response.status})`);
    return response.json() as Promise<T>;
  }
}
