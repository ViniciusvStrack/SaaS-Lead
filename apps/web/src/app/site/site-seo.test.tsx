import { describe, expect, it } from "vitest";

import { metadata } from "./page.js";

describe("site SEO metadata", () => {
  it("defines searchable title and description", () => {
    expect(metadata.title).toContain("SaaS Lead");
    expect(metadata.description).toContain("conversas do WhatsApp");
  });

  it("provides social sharing metadata", () => {
    expect(metadata.openGraph).toMatchObject({ type: "website", locale: "pt_BR" });
    expect(metadata.twitter).toMatchObject({ card: "summary" });
  });
});
