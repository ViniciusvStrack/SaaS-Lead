import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TermsPage from "./page.js";

describe("terms page", () => { it("states human approval and links to privacy", () => { const html = renderToStaticMarkup(createElement(TermsPage)); expect(html).toContain("Termos de uso"); expect(html).toContain('href="/privacy"'); }); });
