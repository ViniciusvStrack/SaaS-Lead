import { describe, expect, it } from "vitest";
import { POST } from "./route";

describe("membership invitation proxy", () => { it("requires a session", async () => { const response = await POST(new Request("http://localhost", { method: "POST", body: "{}" })); expect(response.status).toBe(401); }); });
