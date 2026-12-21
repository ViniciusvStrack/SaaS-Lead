import { describe, expect, it } from "vitest";

const webBaseUrl = process.env.SMOKE_WEB_BASE_URL?.replace(/\/$/, "");
const apiBaseUrl = process.env.SMOKE_API_BASE_URL?.replace(/\/$/, "");

async function expectHealthy(url: string) {
  const response = await fetch(url, { redirect: "manual" });
  expect(response.status, `${url} returned ${response.status}`).toBe(200);
}

describe("provisioned environment HTTP smoke", () => {
  it.skipIf(!webBaseUrl)("serves the public web entry points", async () => {
    for (const path of ["/", "/site", "/login", "/onboarding"]) {
      await expectHealthy(`${webBaseUrl}${path}`);
    }
  });

  it.skipIf(!apiBaseUrl)("reports liveness and readiness from the API", async () => {
    await expectHealthy(`${apiBaseUrl}/health`);
    await expectHealthy(`${apiBaseUrl}/health/ready`);
  });
});
