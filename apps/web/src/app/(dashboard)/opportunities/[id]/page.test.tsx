import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { OpportunityDetailView } from "./view.js";

vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()})}));

describe("opportunity detail", () => {
  it.each(["DRAFT","REJECTED","SENT"])("only shows reusable drafts for %s",status=>{
    const html=renderToStaticMarkup(<OpportunityDetailView result={{status:"ready",item:{id:"test",contactName:"Ana",type:"QUOTE_ABANDONED",priority:"HIGH",status:"OPEN",knownValue:"invalid",ruleVersion:"v1",evidence:[],suggestion:{status,content:"Texto comercial"}}}}/>);
    expect(html.includes("Texto comercial")).toBe(status==="DRAFT");
    expect(html).toContain("Marcar como ganha");
    expect(html).not.toContain("NaN");
  });
  it("mostra evidência real sem controles de envio fictícios", () => {
    const html = renderToStaticMarkup(<OpportunityDetailView result={{ status: "ready", item: { id: "opp-1", contactName: "Cliente A", type: "COMPANY_NO_RESPONSE", priority: "URGENT", status: "OPEN", knownValue: null, evidence: ["mensagem sem resposta"], ruleVersion: "opportunity-rules.v1" } }} />);
    expect(html).toContain("Cliente A");
    expect(html).toContain("Por que identificamos");
    expect(html).toContain("mensagem sem resposta");
    expect(html).not.toContain("Aprovar e enviar");
  });
});
it.each([["90","10,00 abaixo"],["100","igual à estimativa"],["120","20,00 acima"],["0","100,00 abaixo"],[null,"Não informado"]])("compares closing amount %s with the estimate", (wonValue,expected)=>{
  const html=renderToStaticMarkup(<OpportunityDetailView result={{status:"ready",item:{
    id:"won",contactName:"Ana",type:"QUOTE_ABANDONED",priority:"HIGH",status:"WON",knownValue:"100",wonValue:wonValue??null,ruleVersion:"v1",evidence:[]
  }}}/>);
  expect(html).toContain(expected!);
  expect(html).not.toContain("Proposta sem retorno");
  expect(html).toContain("não confirma o recebimento");
});
