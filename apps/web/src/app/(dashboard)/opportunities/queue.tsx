"use client";
import { useState } from "react";
import Link from "next/link";
import type { OpportunityItem } from "../../../lib/opportunities";
import { stages, stageName, priorities, kinds, cents, money, selectQueue, summary } from "./pipeline";
import "./queue.css";

export function Queue({items}:{items:OpportunityItem[]}) {
  const [stage,setStage]=useState<keyof typeof stages>("OPEN");
  const [query,setQuery]=useState("");
  const [kind,setKind]=useState("");
  const [sort,setSort]=useState("priority");
  const metrics=summary(items);
  const rows=selectQueue(items,stage,kind,query,sort);
  const first=rows[0];
  return <div className="sales">
    <p>Total de oportunidades carregadas — {items.length}. Resumo, busca e filtros desta página. A agenda inclui todos os retornos.</p>
    <section className="sales-summary" aria-label="Resumo do pipeline">
      <article>Em aberto<strong>{metrics.open}</strong>Prioridade urgente · {metrics.urgent}</article>
      <article>Valor conhecido em aberto<strong>{money(metrics.total)}</strong>{metrics.priced ? metrics.priced+" com valor registrado" : "Sem estimativa disponível"}</article>
      <article>Vitórias entre as encerradas<strong>{metrics.rate}</strong>{metrics.won} ganhas · {metrics.lost} perdidas</article>
    </section>
    {!items.length ? <p>Nenhuma oportunidade identificada ainda.</p> : <>
      <div className="sales-actions">{(Object.keys(stages) as (keyof typeof stages)[]).map(s=><button type="button" key={s} aria-pressed={stage===s} onClick={()=>setStage(s)}>{stages[s]} ({s==="ALL"?items.length:items.filter(i=>i.status===s).length})</button>)}</div>
      <div className="sales-filters">
        <label>Buscar<input type="search" placeholder="Contato ou trecho da conversa" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <label>Motivo<select value={kind} onChange={e=>setKind(e.target.value)}><option value="">Todos os motivos</option>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label>Ordenar por<select value={sort} onChange={e=>setSort(e.target.value)}><option value="priority">Prioridade e espera</option><option value="oldest">Detecção mais antiga</option><option value="value">Maior valor</option></select></label>
      </div>
      <p role="status">{rows.length} resultado(s) {stage==="OPEN" && first && <Link href={"/opportunities/"+encodeURIComponent(first.id)}>Revisar primeiro · {first.contactName || "Contato sem nome"} →</Link>}</p>
      {!first ? <button onClick={()=>{setKind("");setQuery("");setStage("ALL")}}>Ver todas desta página</button> :
      <div role="table" aria-label="Oportunidades comerciais">
        <div role="row" className="sales-row sales-heading">{["Contato","Motivo identificado","Valor conhecido","Prioridade"].map(t=><b role="columnheader" key={t}>{t}</b>)}</div>
        {rows.map(i=><div role="row" className="sales-row" key={i.id}>
          <span role="cell"><Link href={"/opportunities/"+encodeURIComponent(i.id)}>{i.contactName||"Contato sem nome"}</Link><small>{stageName(i.status)}{i.detectedAt && Number.isFinite(Date.parse(i.detectedAt)) ? " · "+new Date(i.detectedAt).toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo"}) : ""}</small></span>
          <span role="cell">{kinds[i.type]??"Outro sinal"}<small>{i.evidence.find(v=>v.trim())?.slice(0,180)||"Evidência indisponível"}</small></span>
          <strong role="cell">{i.status==="WON" ? <>Fechado · {money(cents(i.wonValue ?? null))}</> : money(cents(i.knownValue))}</strong><span role="cell" data-priority={i.priority}>{priorities[i.priority]??"Não definida"}</span>
        </div>)}
      </div>}
    </>}
  </div>
}
