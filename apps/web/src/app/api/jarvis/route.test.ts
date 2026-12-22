import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { cookiesMock } = vi.hoisted(() => ({ cookiesMock: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: cookiesMock }));
import { GET, POST } from "./[...path]/route";
describe("JARVIS web proxy", () => {
  beforeEach(() => { process.env.API_BASE_URL = "https://api.test"; cookiesMock.mockResolvedValue({ get: vi.fn().mockReturnValue({ value: "session token" }) }); });
  afterEach(() => { vi.unstubAllGlobals(); cookiesMock.mockReset(); delete process.env.API_BASE_URL; });
  it("forwards the session and dynamic path", async () => { const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 })); vi.stubGlobal("fetch", fetcher); const response = await GET(new Request("https://web.test/api/jarvis/audit?actorId=user-1"), { params: Promise.resolve({ path: ["audit"] }) }); expect(response.status).toBe(200); expect(fetcher).toHaveBeenCalledWith("https://api.test/jarvis/audit?actorId=user-1", expect.objectContaining({ headers: { Cookie: "saas_lead_session=session%20token" }, cache: "no-store" })); });
  it("rejects missing sessions before calling the API", async () => { const fetcher = vi.fn<typeof fetch>(); vi.stubGlobal("fetch", fetcher); cookiesMock.mockResolvedValue({ get: vi.fn().mockReturnValue(undefined) }); const response = await POST(new Request("https://web.test/api/jarvis/confirmations", { method: "POST", body: "{}" }), { params: Promise.resolve({ path: ["confirmations"] }) }); expect(response.status).toBe(401); expect(fetcher).not.toHaveBeenCalled(); });
});
