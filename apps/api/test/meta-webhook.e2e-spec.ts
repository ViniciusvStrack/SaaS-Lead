import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { InMemoryInboxStore, InMemoryNumberDirectory, WebhookInbox } from "../src/modules/webhooks/webhook-inbox.js";
import { verifyMetaChallenge } from "../src/modules/webhooks/meta-verification.js";

const secret = "secret";
const payload = Buffer.from(JSON.stringify({ entry: [{ id: "entry-1", changes: [{ value: { metadata: { phone_number_id: "phone-1" }, messages: [{ id: "message-1" }] } }] }] }));
const sign = (body: Buffer) => `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;

describe("Meta webhook inbox", () => {
  it("returns the challenge only for the configured token", () => {
    expect(verifyMetaChallenge({ "hub.mode": "subscribe", "hub.verify_token": "verify", "hub.challenge": "42" }, "verify")).toBe("42");
    expect(() => verifyMetaChallenge({ "hub.mode": "subscribe", "hub.verify_token": "wrong", "hub.challenge": "42" }, "verify")).toThrow();
  });

  it.each([
    [Buffer.from("{}"), "sha256=bad", "invalid_signature"],
    [Buffer.from("not-json"), sign(Buffer.from("not-json")), "malformed_payload"],
    [Buffer.alloc(1025), sign(Buffer.alloc(1025)), "payload_too_large"],
  ])("rejects unsafe input", async (body, signature, reason) => {
    const inbox = new WebhookInbox(secret, new InMemoryNumberDirectory({ "phone-1": "org-a" }), new InMemoryInboxStore(), 1024);
    await expect(inbox.accept(body, signature)).resolves.toEqual({ accepted: false, reason });
  });

  it("persists one processable row for duplicate deliveries", async () => {
    const store = new InMemoryInboxStore();
    const inbox = new WebhookInbox(secret, new InMemoryNumberDirectory({ "phone-1": "org-a" }), store);
    await expect(inbox.accept(payload, sign(payload))).resolves.toEqual({ accepted: true, duplicate: false });
    await expect(inbox.accept(payload, sign(payload))).resolves.toEqual({ accepted: true, duplicate: true });
    expect(store.events.size).toBe(1);
  });

  it("rejects a number that is not associated with a tenant", async () => {
    const inbox = new WebhookInbox(secret, new InMemoryNumberDirectory({}), new InMemoryInboxStore());
    await expect(inbox.accept(payload, sign(payload))).resolves.toEqual({ accepted: false, reason: "unknown_phone_number" });
  });

  it("persists every message and status in a multi-item delivery", async () => {
    const store = new InMemoryInboxStore();
    const multi = Buffer.from(JSON.stringify({ entry: [{ id: "entry-1", changes: [{ value: { metadata: { phone_number_id: "phone-1" }, messages: [{ id: "message-1" }, { id: "message-2" }], statuses: [{ id: "status-1" }] } }] }] }));
    const inbox = new WebhookInbox(secret, new InMemoryNumberDirectory({ "phone-1": "org-a" }), store);
    await expect(inbox.accept(multi, sign(multi))).resolves.toEqual({ accepted: true, duplicate: false });
    expect([...store.events.keys()]).toEqual(["message-1", "message-2", "status-1"]);
  });

  it("rejects stale and future-dated items before writing any event", async () => {
    const store = new InMemoryInboxStore();
    const stale = Buffer.from(JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "phone-1" }, messages: [{ id: "old", timestamp: String(Math.floor(Date.now() / 1000) - 3600) }] } }] }] }));
    const inbox = new WebhookInbox(secret, new InMemoryNumberDirectory({ "phone-1": "org-a" }), store);
    await expect(inbox.accept(stale, sign(stale))).resolves.toEqual({ accepted: false, reason: "stale_or_future_event" });
    expect(store.events.size).toBe(0);
  });
});
