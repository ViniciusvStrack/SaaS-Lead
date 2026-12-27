import { serviceGuide } from "@saas-lead/contracts";
import type { BusinessSettings } from "../../../../lib/settings";
import { FollowUp } from "./follow-up";
import type { ReturnsData } from "../../../../lib/returns";
import { Draft, Outcome } from "./actions";
import { cents, money, stageName } from "../pipeline";
import Link from "next/link";
import type { OpportunityResult } from "../../../../lib/opportunities";

export function OpportunityDetailView({ result,agenda,profile }: { profile?:BusinessSettings|null; result: OpportunityResult; agenda?:ReturnsData|null }) {
  const item = result.status==="ready" ? result.item : null;
  const estimate = cents(item?.knownValue ?? null);
  const closed = cents(item?.wonValue ?? null);
  const difference = closed !== null && estimate !== null ? closed - estimate : null;
  const suggestion = item?.suggestion;
  const guide=profile && item ? serviceGuide(profile,item.type) : null;
  const draft = suggestion && ["DRAFT","APPROVED"].includes(suggestion.status) ? suggestion.content : suggestion ? "" : guide?.example??"";
  const advice = item?.type==="COMPANY_NO_RESPONSE" ? "Confira a última pergunta e responda com um prazo realista." :
    item?.type==="QUOTE_ABANDONED" ? "Pergunte se falta esclarecer preço, prazo ou escopo da proposta." :
    "Confirme se ainda há interesse e ofereça um próximo passo específico.";
  return <main className="review-page">
    <nav className="review-nav"><Link href="/opportunities">← Oportunidades</Link><span>Registro comercial</span></nav>
    {result.status !== "ready" ? <section className="review-card">
      <h1>Oportunidade indisponível</h1>
      <p>{result.status === "unauthenticated" ? <Link href="/login">Entre novamente para continuar.</Link> : result.status === "not-found" ? "Esta oportunidade não foi encontrada na sua empresa." : "Não foi possível carregar a oportunidade agora."}</p>
    </section> : <>
      <header className="review-header"><div><p className="eyebrow">{result.item.priority === "URGENT" ? "PRIORIDADE URGENTE" : "OPORTUNIDADE"}</p><h1>{result.item.contactName}</h1><p>{result.item.status==="SUPPRESSED" ? "Cliente pediu a interrupção do contato comercial." : result.item.status==="WON" ? "Venda registrada pela equipe." : result.item.status==="LOST" ? "Negociação marcada como perdida." : result.item.type === "COMPANY_NO_RESPONSE" ? "Cliente aguardando resposta da equipe." : result.item.type === "QUOTE_ABANDONED" ? "Proposta sem retorno do cliente." : "Conversa aguardando retomada."}</p></div><b className="tag">{stageName(result.item.status)}</b></header>
      <div className="review-grid"><div className="review-aside"><section className="review-card"><h2>Por que identificamos</h2><ul>{result.item.evidence.map((reason, index) => <li key={index}>{reason}</li>)}</ul><p>Regra: {result.item.ruleVersion}</p></section>
      {result.item.status==="OPEN" && draft.trim() && <Draft key={result.item.id} text={draft}/>}
      {result.item.status==="OPEN" && (agenda ? <FollowUp data={agenda} id={result.item.id} key={result.item.id+":"+agenda.version}/> : <p role="alert">Agenda indisponível. Atualize a página para tentar novamente.</p>)}
      <Outcome key={result.item.id+result.item.status} id={result.item.id} status={result.item.status}/>
      </div><aside className="review-aside"><section className="review-card"><h2>Contato</h2><strong>{result.item.contactName}</strong><p>Estimativa inicial · {money(estimate)}</p>
      {result.item.status==="WON" && <>
        <p><strong>Valor fechado · {money(closed)}</strong></p>
        {difference!==null && <p>{difference===0 ? "Fechamento igual à estimativa." :
          money(Math.abs(difference))+(difference>0?" acima":" abaixo")+" da estimativa."}</p>}
        <small>O valor registrado pela equipe não confirma o recebimento.</small>
      </>}</section><section className="review-card"><h2>Próximo passo</h2><p>{result.item.status==="SUPPRESSED" ? "Não envie ofertas ou lembretes comerciais." : result.item.status==="OPEN" ? guide?.action??advice : "Negociação encerrada. Reabra se houver uma nova conversa sobre esta oportunidade."}</p>
      {profile && result.item.status==="OPEN" && <>
        {profile.goals?.[0] && <p><strong>Meta da equipe</strong> · {profile.goals[0]}</p>}
        {profile.commercialPolicies?.map((rule,i)=><p key={i}>Orientação interna · {rule}</p>)}
        {profile.allowedClaims?.length ? <details><summary>Diferenciais confirmados</summary><ul>{profile.allowedClaims.map((text,i)=><li key={i}>{text}</li>)}</ul></details>:null}
      </>}</section></aside></div>
    </>}
  </main>;
}
