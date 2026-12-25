import Link from "next/link";
import type { OpportunitiesResult } from "../../../lib/opportunities";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function Results({ result }: { result: OpportunitiesResult }) {
  if (result.status !== "ready") return result.status === "unauthenticated"
    ? <Link href="/login">Entre para consultar os resultados</Link>
    : <p role="alert">Resultados indisponíveis. Tente novamente.</p>;
  const items = result.items;
  if (!items.length) return <p>Ainda não há oportunidades registradas.</p>;
  const won = items.filter(item => item.status === "WON");
  const lost = items.filter(item => item.status === "LOST");
  const active = items.filter(item => ["OPEN", "IN_PROGRESS"].includes(item.status));
  const closed = won.length + lost.length;
  let cents = 0;
  let priced = 0;
  for (const { knownValue } of won) {
    if (typeof knownValue !== "string" || !/^\d{1,12}(\.\d{1,2})?$/.test(knownValue)) continue;
    const [units, fraction = ""] = knownValue.split(".");
    cents += Number(units) * 100 + Number(fraction.padEnd(2, "0"));
    priced++;
  }
  return <>
    <p>Amostra de {items.length} oportunidades, limitada às 50 detectadas mais recentemente.</p>
    <section className="activity-metrics" aria-label="Resultados comerciais">
      <article><span>Taxa de ganho entre encerradas</span>
        <strong>{closed ? (won.length / closed).toLocaleString("pt-BR",{style:"percent", maximumFractionDigits:1}) : "Sem base"}</strong>
        <small>{won.length} ganhas · {lost.length} perdidas</small></article>
      <article><span>Valor informado nas ganhas</span>
        <strong>{priced ? currency.format(cents / 100) : "Sem valor informado"}</strong>
        <small>{priced} de {won.length} com valor válido. Recebimento e contribuição da Vitracy não verificados.</small></article>
      <article><span>Em aberto ou em andamento</span><strong>{active.length}</strong>
        <small>Confira se cada negociação tem um próximo passo combinado.</small></article>
    </section>
    <section className="activity-panel">
      <h2>Negociações para revisar</h2>
      {active.length === 0 && <p>Nenhuma negociação ativa na amostra.</p>}
      {active.slice(0,5).map(item => <div key={item.id} className="activity-event">
        <i/><span>{item.contactName || "Contato sem nome"}</span>
        <Link href={"/opportunities/"+encodeURIComponent(item.id)}>Revisar</Link>
      </div>)}
      <Link href="/opportunities">Ver oportunidades e agendar retornos</Link>
    </section>
  </>;
}
