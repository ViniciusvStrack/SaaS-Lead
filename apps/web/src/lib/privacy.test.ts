import { describe, expect, it, vi } from "vitest";
import { requestPrivacyAction } from "./privacy";

describe("privacy actions", () => {
  it("posts a confirmed export request and returns its protocol", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ protocol: "PR-1" }), { status: 202 }));
    await expect(requestPrivacyAction("export", fetcher)).resolves.toEqual({ protocol: "PR-1" });
    expect(fetcher).toHaveBeenCalledWith("/api/privacy/export", expect.objectContaining({ method: "POST", body: JSON.stringify({ confirmed: true }) }));
  });

  it("rejects unsuccessful deletion requests", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 502 }));
    await expect(requestPrivacyAction("delete", fetcher)).rejects.toThrow("privacy_action_failed");
  });
});
