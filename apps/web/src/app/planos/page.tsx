import { founders, jarvis, pilot } from "../offer";
import Link from "next/link";
import { COMMERCIAL_PLANS } from "@saas-lead/contracts";
import { PublicBar, LegalLinks } from "../identity";

export const metadata = { title: "Planos e preços | Vitracy" };
export default function Pricing() {
  return <><PublicBar /><main className="vt-copy vt-wide">
    <p>PLANOS MENSAIS</p><h1>Qual é o ritmo da sua equipe?</h1>
    <p>Compare o volume de conversas, as conexões e o tamanho do time.</p>
    <h2>Piloto assistido por convite</h2>
    <p>{pilot}</p><p>{founders}</p>
    <Link href="/demo">Explorar demonstração →</Link>
    <div className="vt-plans">{COMMERCIAL_PLANS.map(plan =>
      <article key={plan.code}>
        <h2>{plan.displayName}</h2>
        <strong>R$ {plan.priceBrl.toLocaleString("pt-BR")}</strong> / mês
        <ul><li>Até {plan.entitlements["users.seat"]} usuários</li>
          {plan.features.map(item => <li key={item}>{item}</li>)}</ul>
        <Link href={`/onboarding?plan=${plan.code}`}>Escolher {plan.displayName} →</Link>
      </article>)}</div>
    <p>{jarvis}</p>
    <p>Já é cliente? <Link href="/billing">Gerencie sua assinatura</Link>.</p>
    <LegalLinks /></main></>;
}
