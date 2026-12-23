import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { requestLoginLink } from "../../../lib/auth-api";
import { POST } from "./request-link/route";
import { GET } from "./verify/route";
import { nextCookie } from "./destination";

vi.mock("../../../lib/auth-api", () => ({
  requestLoginLink: vi.fn(async () => ({ accepted: true })),
  verifyLoginToken: async () => ({ sessionToken: "test-only", expiresAt: new Date(Date.now()+60000).toISOString() }),
}));

it.each([["/onboarding", "/onboarding"], ["//external.example", "/opportunities"]] as const)(
  "returns to an allowed destination after login from %s", async (next, path) => {
    const response = await POST(new Request("https://example.org/api/auth/request-link", {
      method: "POST", body: new URLSearchParams({ email: "test@example.org", next })
    }));
    expect(response.status).toBe(303);
    expect(response.cookies.get(nextCookie)?.value).toBe(path);
    const request = new NextRequest("https://example.org/api/auth/verify?token=example");
    request.cookies.set(nextCookie, next);
    const verified = await GET(request);
    expect(verified.headers.get("location")).toBe("https://example.org" + path);
    expect(verified.cookies.get(nextCookie)?.maxAge).toBe(0);
    expect(verified.cookies.get("saas_lead_session")?.httpOnly).toBe(true);
  }
);

it("does not expose an unexpected verification token outside development", async () => {
  vi.mocked(requestLoginLink).mockResolvedValueOnce({ accepted: true, verificationToken: "not-for-browser" });
  const response = await POST(new Request("https://example.org/api/auth/request-link", {
    method: "POST", body: new URLSearchParams({email:"test@example.org"})
  }));
  expect(response.headers.get("location")).toBe("https://example.org/login?sent=1");
});

it("rejects malformed submissions without requesting a link", async () => {
  vi.clearAllMocks();
  const response = await POST(new Request("https://example.org/api/auth/request-link", {method:"POST",body:"bad"}));
  expect(response.headers.get("location")).toContain("error=email");
  expect(requestLoginLink).not.toHaveBeenCalled();
});
