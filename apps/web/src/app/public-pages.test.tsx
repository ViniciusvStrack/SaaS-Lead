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
  it("keeps invitations and future add-ons separate from checkout", async () => {
    const html = renderToStaticMarkup(createElement(Pricing));
    for (const term of ["por convite", "14 dias", "250 conversas", "sem cartão", "30 empresas", "21 dias", "20%", "6 primeiros meses", "30 minutos", "90 minutos"]) {
      expect(html).toContain(term);
    }
    expect(html).not.toContain("/onboarding?plan=jarvis");
    expect(renderToStaticMarkup(await Onboarding({searchParams: Promise.resolve({ plan: "jarvis" })}))).not.toContain("Plano selecionado:");
  });
  it("matches accents and multiple terms", () => {
    expect(matchingTopics("COBRANCA pagamento")).toHaveLength(1);
    expect(matchingTopics("xyz999")).toHaveLength(0);
    expect(matchingTopics("")).toHaveLength(11);
  });
  it("restricts the login destination", () => {
    expect(destination("/onboarding")).toBe("/onboarding");
    for (const value of ["//external.test", "/admin", null]) expect(destination(value)).toBe("/opportunities");
  });
});
