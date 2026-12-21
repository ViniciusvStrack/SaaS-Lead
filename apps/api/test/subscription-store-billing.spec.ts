import { describe, expect, it, vi } from "vitest";
import { PrismaSubscriptionStore } from "../src/modules/subscriptions/prisma-subscription.store.js";

describe("PrismaSubscriptionStore billing invariants", () => {
  it("persists the Mercado Pago checkout URL", async () => {
    const create = vi.fn().mockResolvedValue({ id: "sub-1", status: "INCOMPLETE" });
    const database = {
      plan: { findUnique: vi.fn().mockResolvedValue({ id: "plan-1" }) },
      subscription: { create },
    } as never;

    await new PrismaSubscriptionStore(database).create({
      organizationId: "org-1",
      planCode: "professional",
      idempotencyKey: "key-1",
      payerEmail: "owner@example.com",
      externalSubscriptionId: "mp-1",
      checkoutUrl: "https://mp.example/checkout",
    });

    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ checkoutUrl: "https://mp.example/checkout" }),
    }));
  });

  it("does not apply an older webhook event", async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 0 });
    const transaction = {
      billingEvent: { create: vi.fn() },
      subscription: { updateMany },
    };
    const database = {
      billingEvent: { findUnique: vi.fn().mockResolvedValue(null) },
      $transaction: vi.fn(async (callback: (tx: typeof transaction) => unknown) => callback(transaction)),
    } as never;

    const result = await new PrismaSubscriptionStore(database).recordEvent({
      externalEventId: "event-old",
      externalSubscriptionId: "mp-1",
      eventCreatedAt: new Date("2026-01-01T00:00:00.000Z"),
      payload: {},
      status: "ACTIVE",
      organizationId: "org-1",
    });

    expect(result).toEqual({ duplicate: false, applied: false });
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ OR: [{ lastEventAt: null }, { lastEventAt: { lt: new Date("2026-01-01T00:00:00.000Z") } }] }),
    }));
  });
});
