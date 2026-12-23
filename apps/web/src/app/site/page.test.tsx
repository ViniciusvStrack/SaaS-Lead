import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import SitePage from "./page.js";

const renderSite = () => renderToStaticMarkup(createElement(SitePage));

describe("commercial landing page", () => {
  it("renders the hero and primary conversion CTAs", () => {
    const html = renderSite();

    expect(html).toContain('aria-labelledby="hero-title"');
    expect(html).toContain("Toda conversa deixa um");
    expect(html).toContain("Vitracy");
    expect(html).toContain('href="/login?next=%2Fonboarding"');
    expect(html).toContain('href="/login"');
    expect(html).toContain("Começar gratuitamente");
  });

  it("renders all commercial plans and their purchase actions", () => {
    const html = renderSite();

    expect(html).toContain("Essencial");
    expect(html).toContain("Crescimento");
    expect(html).toContain("Escala");
    expect(html).toContain("R$ 397");
    expect(html).toContain("R$ 897");
    expect(html).toContain("R$ 1.797");
    expect(html).toContain("R$ 3.497");
    expect(html).toContain("MAIS ESCOLHIDO");
    expect((html.match(/Escolher plano/g) ?? []).length).toBe(4);
    expect(html).toContain('href="/onboarding?plan=essential"');
    expect(html).toContain('href="/onboarding?plan=professional"');
    expect(html).toContain('href="/onboarding?plan=performance"');
    expect(html).toContain('href="/onboarding?plan=jarvis"');
  });

  it("renders accessible FAQ details and core product content", () => {
    const html = renderSite();

    expect(html).toContain('id="como-funciona"');
    expect(html).toContain("Conecte suas conversas");
    expect(html).toContain("Deixe o Vitracy analisar");
    expect(html).toContain("Aja com confiança");
    expect(html).toContain('id="faq"');
    expect((html.match(/<details>/g) ?? []).length).toBe(3);
    expect(html).toContain("Preciso trocar meu WhatsApp?");
    expect(html).toContain("Posso cancelar quando quiser?");
  });
});
