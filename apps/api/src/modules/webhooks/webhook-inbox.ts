import { createHmac, timingSafeEqual } from "node:crypto";

export interface InboxEvent { externalId: string; organizationId: string; phoneNumberId: string; payload: unknown; occurredAt?: Date }
export interface InboxStore { insert(event: InboxEvent): Promise<"inserted" | "duplicate"> }
export interface NumberDirectory { findOrganizationId(phoneNumberId: string): Promise<string | undefined> }
export type AcceptResult = { accepted: true; duplicate: boolean } | { accepted: false; reason: string };

export class WebhookInbox {
  constructor(
    private readonly appSecret: string,
    private readonly numbers: NumberDirectory,
    private readonly store: InboxStore,
    private readonly maxBytes = 1024 * 1024,
    private readonly maxAgeMs = 5 * 60 * 1000,
    private readonly maxFutureSkewMs = 60 * 1000,
  ) {}

  async accept(rawBody: Buffer, signature: string | undefined): Promise<AcceptResult> {
    if (rawBody.byteLength > this.maxBytes) return { accepted: false, reason: "payload_too_large" };
    if (!this.verifySignature(rawBody, signature)) return { accepted: false, reason: "invalid_signature" };
    let payload: unknown;
    try { payload = JSON.parse(rawBody.toString("utf8")); } catch { return { accepted: false, reason: "malformed_payload" }; }
    const identities = extractIdentities(payload);
    if (!identities.length) return { accepted: false, reason: "unsupported_payload" };
    const now = Date.now();
    for (const identity of identities) {
      if (identity.occurredAt && (now - identity.occurredAt.getTime() > this.maxAgeMs || identity.occurredAt.getTime() - now > this.maxFutureSkewMs)) {
        return { accepted: false, reason: "stale_or_future_event" };
      }
    }
    let inserted = 0;
    for (const identity of identities) {
      const organizationId = await this.numbers.findOrganizationId(identity.phoneNumberId);
      if (!organizationId) return { accepted: false, reason: "unknown_phone_number" };
      const result = await this.store.insert({ ...identity, organizationId, payload });
      if (result === "inserted") inserted += 1;
    }
    return { accepted: true, duplicate: inserted === 0 };
  }

  private verifySignature(rawBody: Buffer, signature: string | undefined): boolean {
    if (!signature?.startsWith("sha256=")) return false;
    const hex = signature.slice(7);
    if (!/^[a-f\d]{64}$/i.test(hex)) return false;
    const supplied = Buffer.from(hex, "hex");
    const expected = createHmac("sha256", this.appSecret).update(rawBody).digest();
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  }
}

function extractIdentities(payload: unknown): Array<{ externalId: string; phoneNumberId: string; occurredAt?: Date }> {
  if (!payload || typeof payload !== "object") return [];
  const root = payload as { entry?: Array<{ id?: string; changes?: Array<{ value?: { metadata?: { phone_number_id?: string }; messages?: Array<{ id?: string; timestamp?: string }>; statuses?: Array<{ id?: string; timestamp?: string }> } }> }> };
  const result: Array<{ externalId: string; phoneNumberId: string; occurredAt?: Date }> = [];
  for (const entry of root.entry ?? []) for (const change of entry.changes ?? []) {
    const value = change.value;
    const phoneNumberId = value?.metadata?.phone_number_id;
    if (!phoneNumberId) continue;
    const items = [...(value.messages ?? []), ...(value.statuses ?? [])];
    for (const item of items) {
      if (!item.id) continue;
      const timestamp = item.timestamp ? Number(item.timestamp) * 1000 : undefined;
      result.push({ externalId: item.id, phoneNumberId, ...(timestamp && Number.isFinite(timestamp) ? { occurredAt: new Date(timestamp) } : {}) });
    }
    if (!items.length && entry.id) result.push({ externalId: entry.id, phoneNumberId });
  }
  return result;
}

export class InMemoryInboxStore implements InboxStore {
  readonly events = new Map<string, InboxEvent>();
  async insert(event: InboxEvent): Promise<"inserted" | "duplicate"> {
    if (this.events.has(event.externalId)) return "duplicate";
    this.events.set(event.externalId, event);
    return "inserted";
  }
}

export class InMemoryNumberDirectory implements NumberDirectory {
  constructor(private readonly numbers: Record<string, string>) {}
  async findOrganizationId(phoneNumberId: string): Promise<string | undefined> { return this.numbers[phoneNumberId]; }
}
