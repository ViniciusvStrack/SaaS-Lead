import { describe, expect, it } from "vitest";
import { isWithinReplayWindow, parseWebhookDate } from "../src/modules/subscriptions/subscriptions.controller.js";

describe("Mercado Pago webhook replay policy", () => {
  const now = Date.parse("2026-12-22T15:00:00.000Z");

  it("rejects invalid and missing event dates", () => {
    expect(parseWebhookDate(undefined)).toBeUndefined();
    expect(parseWebhookDate("not-a-date")).toBeUndefined();
  });

  it("accepts only dates inside the ten-minute replay window", () => {
    expect(isWithinReplayWindow(new Date(now - 10 * 60_000), now)).toBe(true);
    expect(isWithinReplayWindow(new Date(now - 10 * 60_000 - 1), now)).toBe(false);
    expect(isWithinReplayWindow(new Date(now + 10 * 60_000), now)).toBe(true);
    expect(isWithinReplayWindow(new Date(now + 10 * 60_000 + 1), now)).toBe(false);
  });
});
