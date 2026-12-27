import {isLossReason,lossReasons} from "../../../lib/loss";
import Link from "next/link";
import type { Report } from "./load";

function currency(value:string) {
  const [units, fraction] = value.split(".");
  return "R$ "+units!.replace(/\B(?=(\d{3})+(?!\d))/g,".")+","+fraction;
}

export function Results({ result }: { result: Report }) {
  if (result.status !== "ready") return result.status === "unauthenticated"
    ? <Link href="/login">Entre para consultar os resultados</Link>
    : <p role="alert">Resultados indisponíveis. Tente novamente.</p>;
  const {total,won,lost,active,priced,amount,overdue,unscheduled,review}=result.data;
  if (!total) return <p>Ainda não há oportunidades registradas.</p>;
  const closed = won + lost;
  return <>
    <p>Histórico completo da empresa · {total} oportunidades registradas</p>
    <section className="activity-metrics" aria-label="Resultados comerciais">
      <article><span>Taxa de ganho entre encerradas</span>
        <strong>{closed ? (won / closed).toLocaleString("pt-BR",{style:"percent", maximumFractionDigits:1}) : "Sem base"}</strong>
        <small>{won} ganhas · {lost} perdidas</small></article>
      <article><span>Valor fechado pela equipe</span>
        <strong>{amount !== null ? currency(amount) : "Sem valor informado"}</strong>
        <small>{priced} de {won} com valor de fechamento. Orçamentos excluídos. Recebimento e contribuição da Vitracy não verificados.</small></article>
      <article><span>Em aberto ou em andamento</span><strong>{active}</strong>
        <small>{overdue} com retorno vencido · {unscheduled} sem retorno marcado</small></article>
    </section>
    {!!result.data.lossReasons?.length && <section className="activity-panel">
      <h2>Por que as negociações foram perdidas?</h2>
      <p>Até 100 oportunidades perdidas, por atualização mais recente. Motivos registrados pela equipe.</p>
      {result.data.lossReasons.map(({code,count})=>{
        const [label,tip]=isLossReason(code)?lossReasons[code]:["Não informado","Registre o motivo ao encerrar uma negociação quando houver evidência."];
        return <div key={code} className="activity-event"><i/><span><b>{label} · {count}</b>{tip}</span></div>;
      })}
    </section>}
    <section className="activity-panel">
      <h2>Negociações para revisar</h2>
      {active === 0 && <p>Nenhuma negociação ativa.</p>}
      {review.map(item => <div key={item.id} className="activity-event">
        <i/><span>{item.contactName || "Contato sem nome"}<small>{{late:"Retorno vencido",missing:"Sem retorno marcado",scheduled:"Retorno agendado"}[item.timing]}</small></span>
        <Link href={"/opportunities/"+encodeURIComponent(item.id)}>Revisar</Link>
      </div>)}
      <Link href="/opportunities">Ver oportunidades e agendar retornos</Link>
    </section>
  </>;
}
