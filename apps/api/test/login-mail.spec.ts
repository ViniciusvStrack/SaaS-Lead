import { expect, it, vi, afterEach } from "vitest";
import { loginMailer } from "../src/modules/auth/login-mail.js";
import { LoginService } from "../src/modules/auth/login.service.js";

const env = { RESEND_API_KEY: "mock", VITRACY_MAIL_FROM: "team@example.org", VITRACY_WEB_ORIGIN: "https://app.example.org" };
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it.each(["", "http://example.org", "https://example.org/path", "https://user@example.org"])("requires a trusted HTTPS origin: %s", origin => {
  expect(() => loginMailer({...env,VITRACY_WEB_ORIGIN:origin})).toThrow("unavailable");
});

it("delivers an encoded link without exposing the provider key in the message", async () => {
  const send = vi.fn().mockResolvedValue(new Response("{}"));
  await loginMailer(env,send)("user@example.org","a+b");
  const body = send.mock.calls[0]?.[1].body;
  expect(body).toContain("https://app.example.org/api/auth/verify?token=a%2Bb");
  expect(body).not.toContain("mock");
});

it.each([200,503])("never returns the production token, provider status %i", async status => {
  vi.stubEnv("NODE_ENV","production");
  for (const [key,value] of Object.entries(env)) vi.stubEnv(key,value);
  const send = vi.fn().mockResolvedValue(new Response("{}", {status}));
  vi.stubGlobal("fetch",send);
  const database = {
    organizationMember:{findFirst: vi.fn().mockResolvedValue({userId:"u",organizationId:"o"})},
    authLoginToken:{ findFirst:vi.fn(),create:vi.fn(),deleteMany:vi.fn() }
  };
  const service = new LoginService(database as never, {} as never);
  await expect(service.requestLink("user@example.org")).resolves.toBeUndefined();
  expect(send).toHaveBeenCalledOnce();
  expect(database.authLoginToken.deleteMany).toHaveBeenCalledTimes(status===200?0:1);
});
