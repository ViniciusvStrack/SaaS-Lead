import { describe, expect, it } from "vitest";
import { canConnectToRedis, redisTestUrl } from "./support/integration-env.js";

const redisUrl = redisTestUrl();
const integration = redisUrl ? describe : describe.skip;
if (!redisUrl) console.info("[integration] skipped Redis connectivity: REDIS_URL is not set");

integration("Redis integration", () => {
  it("connects to the configured test Redis endpoint", async () => {
    expect(redisUrl).toBeDefined();
    await expect(canConnectToRedis(redisUrl!)).resolves.toBe(true);
  });
});
