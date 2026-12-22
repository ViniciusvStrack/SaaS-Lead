import { describe, expect, it } from "vitest";

const apiBaseUrl = process.env.SMOKE_API_BASE_URL?.replace(/\/$/, "");
const sessionCookie = process.env.SMOKE_SESSION_COOKIE?.trim();
const subjectId = process.env.SMOKE_PRIVACY_SUBJECT_ID?.trim();
const deletionRequestKey = process.env.SMOKE_PRIVACY_REQUEST_KEY?.trim();

function skipReason(requirement: string): string {
  return `staging smoke skipped safely: configure ${requirement}`;
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  if (!apiBaseUrl) throw new Error(skipReason("SMOKE_API_BASE_URL"));
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  if (sessionCookie) headers.set("cookie", `saas_lead_session=${encodeURIComponent(sessionCookie)}`);
  return fetch(`${apiBaseUrl}${path}`, { ...init, headers, redirect: "manual" });
}

function expectSafeStatus(response: Response, allowed: number[], endpoint: string) {
  expect(allowed, `${endpoint} returned ${response.status}`).toContain(response.status);
}

describe("staging API smoke", () => {
  it.skipIf(!apiBaseUrl)("checks health and readiness without credentials", async () => {
    const health = await request("/health");
    expectSafeStatus(health, [200], "/health");
    const readiness = await request("/health/ready");
    expectSafeStatus(readiness, [200, 503], "/health/ready");
  });

  it.skipIf(!apiBaseUrl || !sessionCookie)(`checks auth/session (${!apiBaseUrl ? skipReason("SMOKE_API_BASE_URL") : skipReason("SMOKE_SESSION_COOKIE")})`, async () => {
    const session = await request("/auth/session");
    expectSafeStatus(session, [200], "/auth/session");
  });

  it.skipIf(!apiBaseUrl || !sessionCookie)("checks authenticated tenant context", async () => {
    const response = await request("/organizations/current");
    expectSafeStatus(response, [200], "/organizations/current");
    const body = await response.json() as Record<string, unknown>;
    expect(body).not.toHaveProperty("token");
    expect(body).not.toHaveProperty("sessionToken");
  });

  it.skipIf(!apiBaseUrl || !sessionCookie)("checks billing current and usage contracts", async () => {
    for (const endpoint of ["/subscriptions/current", "/subscriptions/usage"]) {
      const response = await request(endpoint);
      expectSafeStatus(response, [200], endpoint);
      const body = await response.json() as Record<string, unknown>;
      expect(body).not.toHaveProperty("accessToken");
      expect(body).not.toHaveProperty("payerEmail");
    }
  });

  it.skipIf(!apiBaseUrl || !sessionCookie || !subjectId)("checks privacy export without mutation", async () => {
    const response = await request(`/privacy/export/${encodeURIComponent(subjectId as string)}`);
    expectSafeStatus(response, [200], "/privacy/export/:subjectId");
    const body = await response.json() as Record<string, unknown>;
    expect(body).not.toHaveProperty("token");
    expect(body).not.toHaveProperty("password");
  });

  it.skipIf(!apiBaseUrl || !sessionCookie || !deletionRequestKey)("checks privacy deletion request is explicit and non-destructive", async () => {
    const response = await request("/privacy/deletions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ requestKey: deletionRequestKey, subjectId: subjectId ?? "smoke-subject", subjectType: "CONTACT" }),
    });
    expectSafeStatus(response, [200, 201, 403], "/privacy/deletions");
    if (response.status === 200 || response.status === 201) {
      const body = await response.json() as Record<string, unknown>;
      expect(body).not.toHaveProperty("email");
      expect(body).not.toHaveProperty("phone");
      expect(body).not.toHaveProperty("token");
    }
  });
});
