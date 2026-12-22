import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { cookiesMock } = vi.hoisted(() => ({ cookiesMock: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: cookiesMock }));
import { POST as exportPrivacy } from "./privacy/export/route";
import { POST as deletePrivacy } from "./privacy/delete/route";

describe("web proxy security contracts", () => {
  beforeEach(() => { process.env.API_BASE_URL = "https://api.test/"; cookiesMock.mockResolvedValue({ get: vi.fn().mockReturnValue({ value: "session;secret" }) }); });
  afterEach(() => { vi.unstubAllGlobals(); cookiesMock.mockReset(); delete process.env.API_BASE_URL; });
  it("encodes the session cookie and strips upstream headers", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json", "set-cookie": "secret=leak" } }));
    vi.stubGlobal("fetch", fetcher);
    const response = await exportPrivacy();
    expect(response.status).toBe(200);
    expect(fetcher.mock.calls[0]?.[1]).toEqual(expect.objectContaining({ headers: { Cookie: "saas_lead_session=session%3Bsecret" }, cache: "no-store" }));
    expect(response.headers.get("set-cookie")).toBeNull();
  });
  it("returns 502 on timeout instead of exposing exception text", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(new Error("private upstream details")));
    const response = await deletePrivacy();
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ message: "Upstream service unavailable" });
  });
});
