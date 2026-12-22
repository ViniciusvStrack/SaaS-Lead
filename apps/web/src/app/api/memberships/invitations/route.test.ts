import { describe, expect, it, vi } from "vitest";
const { cookiesMock } = vi.hoisted(() => ({ cookiesMock: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: cookiesMock }));
import { POST } from "./route";

describe("membership invitation proxy", () => {
  it("requires a session", async () => { cookiesMock.mockResolvedValue({ get: vi.fn().mockReturnValue(undefined) }); const response = await POST(new Request("http://localhost", { method: "POST", body: "{}" })); expect(response.status).toBe(401); });
  it("uses the hardened proxy and encodes the session", async () => {
    process.env.API_BASE_URL = "https://api.test/";
    cookiesMock.mockResolvedValue({ get: vi.fn().mockReturnValue({ value: "session;secret" }) });
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ accepted: true }), { status: 201, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetcher);
    const response = await POST(new Request("http://localhost", { method: "POST", body: "{}", headers: { "content-type": "application/json" } }));
    expect(response.status).toBe(201);
    expect(fetcher.mock.calls[0]?.[1]).toEqual(expect.objectContaining({ signal: expect.any(AbortSignal), headers: { Cookie: "saas_lead_session=session%3Bsecret", "Content-Type": "application/json" } }));
    vi.unstubAllEnvs();
  });
  it("returns a safe gateway error when upstream fails", async () => {
    process.env.API_BASE_URL = "https://api.test";
    cookiesMock.mockResolvedValue({ get: vi.fn().mockReturnValue({ value: "session" }) });
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(new Error("secret upstream detail")));
    const response = await POST(new Request("http://localhost", { method: "POST", body: "{}" }));
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ message: "Upstream service unavailable" });
    vi.unstubAllEnvs();
  });
});
