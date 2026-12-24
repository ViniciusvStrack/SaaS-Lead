import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { OpportunitiesView } from "./view.js";

describe("opportunities page", () => {
  it("shows safe pipeline metrics and accessible loading data", () => {
    const html = renderToStaticMarkup(createElement(OpportunitiesView, { result: { status: "ready", items: [
      { id: "opp/1", contactName: "Cliente A", type: "COMPANY_NO_RESPONSE", priority: "URGENT", status: "OPEN", knownValue: "1250", evidence: ["sinal comercial"], ruleVersion: "opportunity-rules.v1" },
      { id: "opp-2", contactName: "Cliente B", type: "LEAD_GHOSTED", priority: "LOW", status: "OPEN", knownValue: "not-a-number", evidence: [], ruleVersion: "opportunity-rules.v1" },
    ] } }));
    expect(html).toContain("Total de oportunidades");
    expect(html).toContain("Prioridade urgente");
    expect(html).toContain("R$ 1.250,00");
    expect(html).toContain("Não informado");
    expect(html).toContain('role="table"');
    expect(html).toContain("opp%2F1");
    expect(html).not.toContain("not-a-number");
  });

  it("keeps unavailable and empty states explicit", () => {
    const unavailable = renderToStaticMarkup(createElement(OpportunitiesView, { result: { status: "unavailable" } }));
    const empty = renderToStaticMarkup(createElement(OpportunitiesView, { result: { status: "ready", items: [] } }));
    expect(unavailable).toContain("Não foi possível carregar");
    expect(empty).toContain("Nenhuma oportunidade identificada ainda");
    expect(empty).toContain("Resumo do pipeline");
  });

  it("shows known value, evidence and does not claim unproven revenue", () => {
    const html = renderToStaticMarkup(createElement(OpportunitiesView, { result: { status: "ready", items: [{ id: "opp-1", contactName: "Cliente A", type: "COMPANY_NO_RESPONSE", priority: "URGENT", status: "OPEN", knownValue: null, evidence: ["mensagem sem resposta"], ruleVersion: "opportunity-rules.v1" }] } }));
    expect(html).toContain("Oportunidades");
    expect(html).toContain("Valor conhecido");
    expect(html).toContain("Motivo identificado");
    expect(html).not.toContain("probabilidade de fechamento");
    expect(html).not.toContain("Receita recuperada");
    expect(html).toContain("Cliente A");
    expect(html).not.toContain("Lucas Costa");
  });
});
