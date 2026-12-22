import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  InMemoryInboxStore,
  InMemoryNumberDirectory,
  WebhookInbox,
} from "../src/modules/webhooks/webhook-inbox.js";
import {
  BillingWebhookService,
  InMemorySubscriptionStore,
} from "../src/modules/subscriptions/subscription.service.js";
import {
  isWithinReplayWindow,
  parseWebhookDate,
} from "../src/modules/subscriptions/subscriptions.controller.js";

const META_SECRET = "meta-contract-secret";
const signMeta = (body: Buffer) =>
  `sha256=${createHmac("sha256", META_SECRET).update(body).digest("hex")}`;
const metaPayload = (items: unknown[], phoneNumberId = "phone-a") =>
  Buffer.from(JSON.stringify({
    entry: [{ changes: [{ value: { metadata: { phone_number_id: phoneNumberId }, messages: items } }] }],
  }));
const nowSeconds = () => Math.floor(Date.now() / 1000);

function metaInbox(numbers: Record<string, string>, store = new InMemoryInboxStore()) {
  return {
    store,
    inbox: new WebhookInbox(META_SECRET, new InMemoryNumberDirectory(numbers), store),
  };
}

describe("webhook integration contracts", () => {
  it("Meta accepts a signed message and assigns its tenant", async () => {
    const { inbox, store } = metaInbox({ "phone-a": "tenant-a" });
    const body = metaPayload([{ id: "meta-accepted" }]);
    await expect(inbox.accept(body, signMeta(body))).resolves.toEqual({ accepted: true, duplicate: false });
    expect(store.events.get("meta-accepted")?.organizationId).toBe("tenant-a");
  });

  it("Meta deduplicates the same delivery without creating another event", async () => {
    const { inbox, store } = metaInbox({ "phone-a": "tenant-a" });
    const body = metaPayload([{ id: "meta-duplicate" }]);
    await inbox.accept(body, signMeta(body));
    await expect(inbox.accept(body, signMeta(body))).resolves.toEqual({ accepted: true, duplicate: true });
    expect(store.events.size).toBe(1);
  });

  it("Meta persists every message in a batch, including a repeated item only once", async () => {
    const { inbox, store } = metaInbox({ "phone-a": "tenant-a" });
    const body = metaPayload([{ id: "meta-batch-1" }, { id: "meta-batch-2" }, { id: "meta-batch-1" }]);
    await expect(inbox.accept(body, signMeta(body))).resolves.toEqual({ accepted: true, duplicate: false });
    expect([...store.events.keys()]).toEqual(["meta-batch-1", "meta-batch-2"]);
  });

  it("Meta rejects an unknown phone number before persisting anything", async () => {
    const { inbox, store } = metaInbox({});
    const body = metaPayload([{ id: "meta-unknown-tenant" }]);
    await expect(inbox.accept(body, signMeta(body))).resolves.toEqual({ accepted: false, reason: "unknown_phone_number" });
    expect(store.events.size).toBe(0);
  });

  it("Meta rejects an invalid signature before parsing the payload", async () => {
    const { inbox, store } = metaInbox({ "phone-a": "tenant-a" });
    const body = metaPayload([{ id: "meta-forged" }]);
    await expect(inbox.accept(body, "sha256=not-a-valid-signature")).resolves.toEqual({ accepted: false, reason: "invalid_signature" });
    expect(store.events.size).toBe(0);
  });

  it("Meta rejects stale messages and does not partially persist a batch", async () => {
    const { inbox, store } = metaInbox({ "phone-a": "tenant-a" });
    const body = metaPayload([{ id: "meta-stale", timestamp: String(nowSeconds() - 3600) }, { id: "meta-valid" }]);
    await expect(inbox.accept(body, signMeta(body))).resolves.toEqual({ accepted: false, reason: "stale_or_future_event" });
    expect(store.events.size).toBe(0);
  });

  it("Meta rejects future messages beyond the allowed clock skew", async () => {
    const { inbox, store } = metaInbox({ "phone-a": "tenant-a" });
    const body = metaPayload([{ id: "meta-future", timestamp: String(nowSeconds() + 120) }]);
    await expect(inbox.accept(body, signMeta(body))).resolves.toEqual({ accepted: false, reason: "stale_or_future_event" });
    expect(store.events.size).toBe(0);
  });

  it("Meta keeps two phone numbers isolated to their respective tenants", async () => {
    const { inbox, store } = metaInbox({ "phone-a": "tenant-a", "phone-b": "tenant-b" });
    const first = metaPayload([{ id: "meta-tenant-a" }], "phone-a");
    const second = metaPayload([{ id: "meta-tenant-b" }], "phone-b");
    await inbox.accept(first, signMeta(first));
    await inbox.accept(second, signMeta(second));
    expect(store.events.get("meta-tenant-a")?.organizationId).toBe("tenant-a");
    expect(store.events.get("meta-tenant-b")?.organizationId).toBe("tenant-b");
  });

  it("Mercado Pago accepts dates at both replay-window boundaries", () => {
    const now = Date.parse("2026-12-22T15:00:00.000Z");
    expect(isWithinReplayWindow(new Date(now - 600_000), now)).toBe(true);
    expect(isWithinReplayWindow(new Date(now + 600_000), now)).toBe(true);
  });

  it("Mercado Pago rejects dates outside the replay window", () => {
    const now = Date.parse("2026-12-22T15:00:00.000Z");
    expect(isWithinReplayWindow(new Date(now - 600_001), now)).toBe(false);
    expect(isWithinReplayWindow(new Date(now + 600_001), now)).toBe(false);
  });

  it("Mercado Pago rejects missing and malformed event timestamps", () => {
    expect(parseWebhookDate(undefined)).toBeUndefined();
    expect(parseWebhookDate("")).toBeUndefined();
    expect(parseWebhookDate("not-a-date")).toBeUndefined();
  });

  it("Mercado Pago deduplicates an event and preserves the first application", () => {
    const store = new InMemorySubscriptionStore();
    const service = new BillingWebhookService(store);
    const event = { provider: "mercadopago" as const, externalEventId: "mp-duplicate", externalSubscriptionId: "sub-a", organizationId: "tenant-a", planCode: "growth", status: "ACTIVE" as const, createdAt: new Date("2026-12-22T15:00:00Z") };
    service.process(event);
    service.process({ ...event, status: "CANCELED" });
    expect(store.events).toHaveLength(1);
    expect(store.findByOrganization("tenant-a")?.status).toBe("ACTIVE");
  });

  it("Mercado Pago ignores out-of-order events but applies newer events", () => {
    const store = new InMemorySubscriptionStore();
    const service = new BillingWebhookService(store);
    const base = { provider: "mercadopago" as const, externalSubscriptionId: "sub-order", organizationId: "tenant-a", planCode: "growth" };
    service.process({ ...base, externalEventId: "mp-new", status: "ACTIVE" as const, createdAt: new Date("2026-12-22T15:02:00Z") });
    service.process({ ...base, externalEventId: "mp-old", status: "CANCELED" as const, createdAt: new Date("2026-12-22T15:01:00Z") });
    expect(store.findByOrganization("tenant-a")?.status).toBe("ACTIVE");
    expect(store.events.filter((event) => event.applied)).toHaveLength(1);
  });

  it("Mercado Pago keeps subscriptions from different tenants isolated", () => {
    const store = new InMemorySubscriptionStore();
    const service = new BillingWebhookService(store);
    const event = { provider: "mercadopago" as const, externalSubscriptionId: "sub-isolated", planCode: "growth", status: "ACTIVE" as const, createdAt: new Date("2026-12-22T15:00:00Z") };
    service.process({ ...event, externalEventId: "mp-tenant-a", organizationId: "tenant-a" });
    service.process({ ...event, externalEventId: "mp-tenant-b", organizationId: "tenant-b" });
    expect(store.findByOrganization("tenant-a")?.organizationId).toBe("tenant-a");
    expect(store.findByOrganization("tenant-b")?.organizationId).toBe("tenant-b");
    expect(store.subscriptions).toHaveLength(2);
  });
});
