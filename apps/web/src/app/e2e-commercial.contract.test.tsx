import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import SitePage from "./site/page.js";
import LoginPage from "./(auth)/login/page.js";
import OnboardingPage from "./(onboarding)/onboarding/page.js";
import { OpportunitiesView } from "./(dashboard)/opportunities/page.js";
import Loading from "./(dashboard)/opportunities/loading.js";
import ErrorPage from "./(dashboard)/opportunities/error.js";

describe("commercial E2E contracts", () => {
  it("connects landing, pricing, login, and onboarding with safe internal links", async () => {
    const landing = renderToStaticMarkup(createElement(SitePage));
    expect(landing).toContain('href="/login?next=%2Fonboarding"');
    expect(landing).toContain("Planos que acompanham seu ritmo");
    expect(landing).toContain('id="planos"');

    const login = renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({ next: "/onboarding" }) }));
    expect(login).toContain('value="/onboarding"');
    expect(login).not.toContain("javascript:");

    const onboarding = renderToStaticMarkup(await OnboardingPage({ searchParams: Promise.resolve({ plan: "professional_v2" }) }));
    expect(onboarding).toContain("Plano selecionado:");
    expect(onboarding).toContain("Profissional");
    expect(onboarding).toContain("Configure sua operação");
  });

  it("rejects external and protocol-based redirects", async () => {
    for (const next of ["https://evil.example", "//evil.example", "javascript:alert(1)"]) {
      const html = renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({ next }) }));
      expect(html).toContain('value="/"');
      expect(html).not.toContain("evil.example");
      expect(html).not.toContain("javascript:");
    }
  });

  it("renders loading and recoverable error states without leaking upstream details", () => {
    const loading = renderToStaticMarkup(createElement(Loading));
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain('role="status"');

    const reset = vi.fn();
    const error = renderToStaticMarkup(createElement(ErrorPage, {
      error: new Error("upstream secret token should not render"),
      reset,
    }));
    expect(error).toContain('role="alert"');
    expect(error).toContain("Tentar novamente");
    expect(error).not.toContain("upstream secret token");
  });

  it("handles an expired session as an unauthenticated dashboard state", () => {
    const html = renderToStaticMarkup(createElement(OpportunitiesView, { result: { status: "unauthenticated" } }));
    expect(html).toContain("acesso por e-mail");
    expect(html).not.toContain("token");
    expect(html).not.toContain("undefined");
  });

  it("shows honest zero metrics for a new tenant with no opportunities", () => {
    const html = renderToStaticMarkup(createElement(OpportunitiesView, { result: { status: "ready", items: [] } }));
    expect(html).toContain("Total de oportunidades");
    expect(html).toContain("Nenhuma oportunidade identificada ainda");
    expect(html).toContain("Sem estimativa disponível");
    expect(html).not.toContain("Receita recuperada");
  });
});
