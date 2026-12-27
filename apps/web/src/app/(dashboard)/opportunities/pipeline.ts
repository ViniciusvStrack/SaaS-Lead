import type { OpportunityItem } from "../../../lib/opportunities";

export const stages = { OPEN: "Em aberto", WON: "Ganhas", LOST: "Perdidas", ALL: "Todas" };
export const kinds: Record<string,string> = {
  COMPANY_NO_RESPONSE: "Cliente aguardando a equipe",
  QUOTE_ABANDONED: "Proposta sem retorno",
  LEAD_GHOSTED: "Conversa parada",
};
export const priorities: Record<string,string> = { URGENT:"Urgente", HIGH:"Alta", MEDIUM:"Média", LOW:"Baixa" };
export const stageName = (status:string) => status === "SUPPRESSED" ? "Contato suspenso" : status === "WON" ? "Ganha" : status === "LOST" ? "Perdida" : status === "OPEN" ? "Em aberto" : "Outro estado";
export function cents(value: string | null) {
  if (!value || !/^\d{1,12}(?:\.\d{1,2})?$/.test(value)) return null;
  return Math.round(Number(value)*100);
}
export function money(amount:number|null) {
  return amount === null ? "Não informado" : (amount/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
}
const displayedValue = (item:OpportunityItem) => cents(item.status==="WON" ? item.wonValue??null : item.knownValue)??-1;
const rank = (item:OpportunityItem) => ["LOW","MEDIUM","HIGH","URGENT"].indexOf(item.priority);
const date = (item:OpportunityItem) => Date.parse(item.detectedAt ?? "") || Number.MAX_SAFE_INTEGER;
const normalize = (text:string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export function selectQueue(items:OpportunityItem[], stage:keyof typeof stages, kind:string, query:string, sort:string) {
  const term = normalize(query);
  return items.filter(i=>(stage==="ALL" || i.status===stage) && (!kind || kind===i.type)
    && normalize([i.contactName,...i.evidence].join(" ")).includes(term))
    .sort((a,b)=>{
      const wait = date(a)-date(b);
      const priority = rank(b)-rank(a);
      const value = displayedValue(b)-displayedValue(a);
      return sort==="value" ? value || priority || wait : sort==="oldest" ? wait || priority : priority || wait || value;
    });
}
export function summary(items:OpportunityItem[]) {
  const open = items.filter(i=>i.status==="OPEN");
  const won = items.filter(i=>i.status==="WON").length;
  const lost = items.filter(i=>i.status==="LOST").length;
  const amounts = open.flatMap(i=>{const v=cents(i.knownValue); return v===null?[]:[v]});
  return {open:open.length, urgent:open.filter(i=>i.priority==="URGENT").length,won,lost,
    rate:won+lost ? Math.round(100*won/(won+lost))+"%" : "Sem decisões",
    total:amounts.length ? amounts.reduce((a,b)=>a+b,0) : null, priced: amounts.length};
}
