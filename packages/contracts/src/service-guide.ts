type Profile = {industry?:string; tone?:string; goals?:string[]; commercialPolicies?:string[]; allowedClaims?:string[]};
const clean = (v:string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();

export function serviceGuide(profile:Profile, issue:string) {
  const industry=clean(profile.industry??"");
  const goal=profile.goals?.[0]?.trim();
  const objective=clean(goal??"");
  const intro=profile.tone==="direto"?"":profile.tone==="acolhedor"?"Olá! Tudo bem? ":"Olá! ";
  const vehicle=/veiculo|automot|seminovo|automovel|revenda de carros/.test(industry);
  const property=/imobili|imoveis/.test(industry);
  const solar=/solar|fotovolta/.test(industry);
  const custom=/moveis planejados|marcenaria/.test(industry);
  const qualify=vehicle?"Qual modelo e faixa de preço você procura?":
    property?"Qual bairro e faixa de valor você prefere?":
    solar?"Qual é o consumo médio mensal em kWh do imóvel?":
    custom?"Qual ambiente você quer planejar e quais são as medidas aproximadas?":
    "O que é mais importante para você nessa escolha?";
  const question=issue==="COMPANY_NO_RESPONSE" ? null :
    issue==="QUOTE_ABANDONED" ? "Ficou alguma dúvida sobre o prazo ou o valor da proposta?" :
    /visita|test drive|test-drive/.test(objective) && (vehicle||property) ? "Qual seria um bom horário para uma visita?" :
    /reuniao|agendamento/.test(objective) ? "Qual horário seria melhor para conversarmos?" : qualify;
  const action=issue==="COMPANY_NO_RESPONSE"?"Responda primeiro à pergunta que ficou pendente. Confira a disponibilidade antes de confirmar prazos.":
    issue==="QUOTE_ABANDONED"?"Identifique o que impede a decisão antes de oferecer novas condições.":
    "Confira se a informação já consta na conversa. Se faltar, pergunte apenas o necessário.";
  const check=vehicle?"Confira modelo e disponibilidade no estoque.":property?"Confira imóvel, bairro e disponibilidade para visita.":solar?"Confirme o consumo antes de estimar economia.":custom?"Confirme medidas e materiais antes de orçar.":"";
  const policy=profile.commercialPolicies?.[0]?.trim();
  const guide=[action,check,question,goal?"Objetivo da equipe: "+goal:null,policy?"Orientação interna: "+policy:null].filter(Boolean).join(" ").slice(0,500);
  return {action:[action,check].filter(Boolean).join(" "),guide,example:question?intro+question:null};
}
