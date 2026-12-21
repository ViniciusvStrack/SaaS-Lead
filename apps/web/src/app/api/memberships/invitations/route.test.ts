import { describe, expect, it, vi } from "vitest";
const { cookiesMock } = vi.hoisted(() => ({ cookiesMock: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: cookiesMock }));
import { POST } from "./route";

describe("membership invitation proxy", () => { it("requires a session", async () => { cookiesMock.mockResolvedValue({ get: vi.fn().mockReturnValue(undefined) }); const response = await POST(new Request("http://localhost", { method: "POST", body: "{}" })); expect(response.status).toBe(401); }); });
