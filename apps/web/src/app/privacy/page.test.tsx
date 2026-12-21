import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PrivacyPage from "./page.js";

describe("privacy page", () => { it("explains data controls and links back", () => { const html = renderToStaticMarkup(createElement(PrivacyPage)); expect(html).toContain("Política de privacidade"); expect(html).toContain('href="/site"'); }); });
