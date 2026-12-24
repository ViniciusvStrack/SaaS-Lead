import {it,expect} from "vitest";
import {serviceGuide} from "./service-guide.js";
it("keeps internal rules out of drafts",()=>{
 const plan=serviceGuide({industry:"Seminovos",tone:"direto",goals:["Agendar visita"],commercialPolicies:["Aprovar com gerente"]},"LEAD_GHOSTED");
 expect(plan.example).toBe("Qual seria um bom horário para uma visita?");
 expect(plan.guide).toContain("Aprovar com gerente");
});
it("asks about the specific operation without inventing terms",()=>{
 expect(serviceGuide({industry:"Imobiliária"},"LEAD_GHOSTED").example).toContain("bairro");
 expect(serviceGuide({industry:"Energia solar"},"LEAD_GHOSTED").example).toContain("kWh");
 expect(serviceGuide({industry:"Móveis planejados"},"LEAD_GHOSTED").example).toContain("ambiente");
 expect(serviceGuide({industry:"Veículos"},"COMPANY_NO_RESPONSE").example).toBeNull();
});
it("checks inventory before answering a customer of a used vehicle store",()=>{
  const guidance=serviceGuide({industry:"Loja de seminovos"},"COMPANY_NO_RESPONSE");
  expect(guidance.action).toContain("estoque");
  expect(guidance.example).toBeNull();
});
