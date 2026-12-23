import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./route";

afterEach(() => vi.unstubAllEnvs());

it.each([["production", "true"], ["development", "false"], ["test", "true"]])(
  "keeps the local inbox private in %s with flag %s", async (mode, enabled) => {
    vi.stubEnv("NODE_ENV", mode);
    vi.stubEnv("VITRACY_LOCAL_BOARD", enabled);
    const response = await GET();
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
  },
);
