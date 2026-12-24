import { serviceGuide } from "@saas-lead/contracts";
import type { BusinessSettings } from "../../../../lib/settings";
import { readProfile } from "../../../../lib/service-profile";
import { FollowUp } from "./follow-up";
import { loadReturns, type ReturnsData } from "../../../../lib/returns";
import { Draft, Outcome } from "./actions";
import { cents, money, stageName } from "../pipeline";
import Link from "next/link";
import { cookies } from "next/headers";
import { loadOpportunity, type OpportunityResult } from "../../../../lib/opportunities";
import "./detail.css";

export const dynamic = "force-dynamic";

export default async function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = (await cookies()).get("saas_lead_session")?.value;
  const [result,agenda,profile] = await Promise.all([loadOpportunity(id, token, process.env.API_BASE_URL), loadReturns(token,id),readProfile<BusinessSettings>(token,"settings")]);
  return <OpportunityDetailView result={result} agenda={agenda} profile={profile} />;
}

export function OpportunityDetailView({ result,agenda,profile }: { profile?:BusinessSettings|null; result: OpportunityResult; agenda?:ReturnsData|null }) {
  const item = result.status==="ready" ? result.item : null;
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
      <header className="review-header"><div><p className="eyebrow">{result.item.priority === "URGENT" ? "PRIORIDADE URGENTE" : "OPORTUNIDADE"}</p><h1>{result.item.contactName}</h1><p>{result.item.type === "COMPANY_NO_RESPONSE" ? "Cliente aguardando resposta da equipe." : result.item.type === "QUOTE_ABANDONED" ? "Proposta sem retorno do cliente." : "Conversa aguardando retomada."}</p></div><b className="tag">{stageName(result.item.status)}</b></header>
      <div className="review-grid"><div className="review-aside"><section className="review-card"><h2>Por que identificamos</h2><ul>{result.item.evidence.map((reason, index) => <li key={index}>{reason}</li>)}</ul><p>Regra: {result.item.ruleVersion}</p></section>
      {result.item.status==="OPEN" && draft.trim() && <Draft key={result.item.id} text={draft}/>}
      {result.item.status==="OPEN" && (agenda ? <FollowUp data={agenda} id={result.item.id} key={result.item.id+":"+agenda.version}/> : <p role="alert">Agenda indisponível. Atualize a página para tentar novamente.</p>)}
      <Outcome key={result.item.id+result.item.status} id={result.item.id} status={result.item.status}/>
      </div><aside className="review-aside"><section className="review-card"><h2>Contato</h2><strong>{result.item.contactName}</strong><p>Valor conhecido: {money(cents(result.item.knownValue))}</p></section><section className="review-card"><h2>Próximo passo</h2><p>{result.item.status==="OPEN" ? guide?.action??advice : "Negociação encerrada. Reabra se houver uma nova conversa sobre esta oportunidade."}</p>
      {profile && result.item.status==="OPEN" && <>
        {profile.goals?.[0] && <p><strong>Meta da equipe</strong> · {profile.goals[0]}</p>}
        {profile.commercialPolicies?.map((rule,i)=><p key={i}>Orientação interna · {rule}</p>)}
        {profile.allowedClaims?.length ? <details><summary>Diferenciais confirmados</summary><ul>{profile.allowedClaims.map((text,i)=><li key={i}>{text}</li>)}</ul></details>:null}
      </>}</section></aside></div>
    </>}
  </main>;
}
