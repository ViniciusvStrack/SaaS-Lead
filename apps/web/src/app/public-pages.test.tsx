import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import Home from "./page";
import Pricing from "./planos/page";
import { matchingTopics } from "./ajuda/questions";
import { destination } from "./api/auth/destination";
import Onboarding from "./(onboarding)/onboarding/page";

describe("Vitracy", () => {
  it("separates the public entry point from the demo", () => {
    const html = renderToStaticMarkup(createElement(Home));
    for (const path of ["/demo", "/ajuda", "/planos", "/login", "/privacy", "/terms"]) {
      expect(html).toContain('href="' + path + '"');
    }
  });
  it("supports the voice plan throughout selection", async () => {
    expect(renderToStaticMarkup(createElement(Pricing))).toContain("/onboarding?plan=jarvis");
    expect(renderToStaticMarkup(await Onboarding({searchParams: Promise.resolve({ plan: "jarvis" })}))).toContain("Jarvis");
  });
  it("matches accents and multiple terms", () => {
    expect(matchingTopics("COBRANCA pagamento")).toHaveLength(1);
    expect(matchingTopics("xyz999")).toHaveLength(0);
    expect(matchingTopics("")).toHaveLength(8);
  });
  it("restricts the login destination", () => {
    expect(destination("/onboarding")).toBe("/onboarding");
    for (const value of ["//external.test", "/admin", null]) expect(destination(value)).toBe("/opportunities");
  });
});
