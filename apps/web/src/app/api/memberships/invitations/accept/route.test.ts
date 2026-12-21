import { describe, expect, it, vi } from "vitest";

describe("accept invitation proxy", () => { it("returns an unavailable response without API configuration", async () => { vi.stubEnv("API_BASE_URL", ""); const { POST } = await import("./route"); const response = await POST(new Request("http://localhost", { method: "POST", body: "{}" })); expect(response.status).toBe(503); vi.unstubAllEnvs(); }); });
