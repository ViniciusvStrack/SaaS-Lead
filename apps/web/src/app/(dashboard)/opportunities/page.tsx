import Link from "next/link";
import { cookies } from "next/headers";
import { loadOpportunities, type OpportunitiesResult, type OpportunityItem } from "../../../lib/opportunities";

export const dynamic = "force-dynamic";

const labels: Record<string, string> = {
  QUOTE_ABANDONED: "Proposta sem retorno",
  LEAD_GHOSTED: "Lead sem retorno",
  COMPANY_NO_RESPONSE: "Aguardando resposta da equipe",
};
const priorities: Record<string, { label: string; color: string }> = {
  URGENT: { label: "Urgente", color: "red" },
  HIGH: { label: "Alta", color: "orange" },
  MEDIUM: { label: "Média", color: "purple" },
};

export default async function OpportunitiesPage() {
  const token = (await cookies()).get("saas_lead_session")?.value;
  const result = await loadOpportunities(token, process.env.API_BASE_URL);
  return <OpportunitiesView result={result} />;
}

export function OpportunitiesView({ result }: { result: OpportunitiesResult }) {
  const metrics = result.status === "ready" ? summarize(result.items) : null;
  return <main className="simple-page">
    <Link className="back" href="/">← Voltar ao site</Link>
    <p className="eyebrow">PIPELINE COMERCIAL</p>
    <h1>Oportunidades</h1>
    <p className="subtitle">Sinais comerciais priorizados com regras determinísticas e evidências da conversa.</p>
    {result.status === "unauthenticated" && <p className="demo-notice compact">O acesso por e-mail ainda está sendo conectado. As oportunidades reais aparecerão aqui após a ativação do login.</p>}
    {result.status === "unavailable" && <p className="demo-notice compact">Não foi possível carregar as oportunidades agora. Tente novamente em instantes.</p>}
    {result.status === "ready" && <Metrics metrics={metrics!} />}
    {result.status === "ready" && result.items.length === 0 && <section className="demo-notice compact" aria-live="polite">
      <strong>Nenhuma oportunidade identificada ainda.</strong>
      <p>Quando uma conversa revelar um sinal comercial, ele aparecerá aqui com a evidência correspondente.</p>
    </section>}
    {result.status === "ready" && result.items.length > 0 && <section className="opportunities-table">
      <div role="table" aria-label="Oportunidades comerciais">
        <div role="row" className="opportunities-table-header"><span role="columnheader">Contato e oportunidade</span><span role="columnheader">Motivo identificado</span><span role="columnheader">Valor conhecido</span><span role="columnheader">Prioridade</span></div>
        {result.items.map((item) => <Row key={item.id} item={item} />)}
      </div>
    </section>}
  </main>;
}

function summarize(items: OpportunityItem[]) {
  const knownValues = items.map((item) => safeAmount(item.knownValue)).filter((value): value is number => value !== null);
  return { total: items.length, urgent: items.filter((item) => item.priority === "URGENT").length, knownValue: knownValues.reduce((sum, value) => sum + value, 0), valuedCount: knownValues.length };
}

function Metrics({ metrics }: { metrics: { total: number; urgent: number; knownValue: number; valuedCount: number } }) {
  const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(metrics.knownValue);
  return <section className="opportunity-metrics" aria-label="Resumo do pipeline" aria-live="polite">
    <article><span>Total de oportunidades</span><strong>{metrics.total}</strong></article>
    <article><span>Prioridade urgente</span><strong>{metrics.urgent}</strong></article>
    <article><span>Valor conhecido</span><strong>{metrics.valuedCount ? money : "Não informado"}</strong><small>{metrics.valuedCount ? `${metrics.valuedCount} com valor registrado` : "Sem estimativa disponível"}</small></article>
  </section>;
}

function safeAmount(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 && amount <= 1_000_000_000 ? amount : null;
}

function Row({ item }: { item: OpportunityItem }) {
  const priority = priorities[item.priority] ?? priorities.MEDIUM!;
  const amount = safeAmount(item.knownValue);
  const value = amount === null ? "Não informado" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(amount);
  const evidence = (item.evidence.find((entry) => typeof entry === "string" && entry.trim()) ?? "Evidência indisponível").slice(0, 240);
  return <div role="row" className="opportunity-row">
    <span role="cell"><Link href={`/opportunities/${encodeURIComponent(item.id)}`}><strong>{item.contactName || "Contato sem nome"}</strong></Link><small>{labels[item.type] ?? "Oportunidade"}</small></span>
    <span role="cell">{evidence}</span>
    <b role="cell" aria-label={`Valor conhecido: ${value}`}>{value}</b>
    <i role="cell" className={`tag ${priority.color}`} aria-label={`Prioridade: ${priority.label}`}>{priority.label}</i>
  </div>;
}
