import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LoginPage from "./page.js";

describe("commercial login funnel", () => {
  it("preserves only safe internal destinations", async () => {
    const html = renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({ next: "/onboarding" }) }));
    expect(html).toContain('value="/onboarding"');
    expect(html).not.toContain("javascript:");
  });

  it("falls back to dashboard for an external destination", async () => {
    const html = renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({ next: "https://evil.example" }) }));
    expect(html).toContain('value="/"');
    expect(html).not.toContain("evil.example");
  });
});
