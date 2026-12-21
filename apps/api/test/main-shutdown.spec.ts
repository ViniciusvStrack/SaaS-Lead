import { describe, expect, it } from "vitest";

describe("API shutdown contract", () => {
  it("keeps the shutdown signal contract explicit", async () => {
    const source = await import("node:fs/promises");
    const main = await source.readFile(new URL("../src/main.ts", import.meta.url), "utf8");

    expect(main).toContain('process.once("SIGTERM"');
    expect(main).toContain('process.once("SIGINT"');
    expect(main).toContain("await app.close()");
  });
});
