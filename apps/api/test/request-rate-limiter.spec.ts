import { describe, expect, it } from "vitest";

import { RequestRateLimiter } from "../src/request-rate-limiter.js";

describe("RequestRateLimiter", () => {
  it("allows requests within a window and blocks the next one", () => {
    const limiter = new RequestRateLimiter(2, 1_000);
    expect(limiter.check({ ip: "127.0.0.1", path: "/login" }, 10)).toMatchObject({ allowed: true, remaining: 1 });
    expect(limiter.check({ ip: "127.0.0.1", path: "/login" }, 20)).toMatchObject({ allowed: true, remaining: 0 });
    expect(limiter.check({ ip: "127.0.0.1", path: "/login" }, 30)).toMatchObject({ allowed: false, remaining: 0 });
  });

  it("resets independently per path and time window", () => {
    const limiter = new RequestRateLimiter(1, 1_000);
    expect(limiter.check({ ip: "a", path: "/login" }, 10).allowed).toBe(true);
    expect(limiter.check({ ip: "a", path: "/health" }, 10).allowed).toBe(true);
    expect(limiter.check({ ip: "a", path: "/login" }, 1_011).allowed).toBe(true);
  });

  it("never reports a negative retry window", () => {
    const limiter = new RequestRateLimiter(1, 1_000);
    const middleware = limiter.middleware();
    const headers = new Map<string, string>();
    const response = { setHeader: (name: string, value: string) => headers.set(name, value), status: () => response, end: () => undefined };
    middleware({ ip: "a", path: "/login" }, response, () => undefined);
    middleware({ ip: "a", path: "/login" }, response, () => undefined);
    expect(Number(headers.get("Retry-After"))).toBeGreaterThanOrEqual(0);
  });
});
