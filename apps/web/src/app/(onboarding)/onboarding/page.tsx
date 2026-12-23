import { pilot, founders } from "../../offer";
import { COMMERCIAL_PLANS } from "@saas-lead/contracts";
import OnboardingForm from "./onboarding-form";
import "./onboarding.css";


export default async function OnboardingPage({ searchParams }: { searchParams?: Promise<{ plan?: string }> }) {
  const requestedPlan = (await searchParams)?.plan;
  const plan = COMMERCIAL_PLANS.find(item => item.code === requestedPlan);
  const planCode = plan?.code;
  return <main className="setup-page"><div className="setup-shell"><aside className="setup-steps"><div className="setup-brand">V</div><p>CONFIGURAÇÃO</p><ol><li className="current"><b>1</b>Empresa</li><li><b>2</b>Atendimento</li><li><b>3</b>Políticas</li><li><b>4</b>WhatsApp</li></ol><small>Você pode sair e continuar depois.</small></aside><section className="setup-content"><header><span>Etapa 1 de 4</span><h1>Configure sua operação</h1><p>Informações universais para personalizar análises e sugestões, independentemente do seu segmento.</p><p>{pilot}</p><p>{founders}</p>{plan && <p className="selected-plan" role="status">Plano selecionado: <strong>{plan.displayName}</strong> — R$ {plan.priceBrl}/mês, até {Number(plan.entitlements["messages.analyze"]).toLocaleString("pt-BR")} conversas/mês</p>}</header><OnboardingForm planCode={planCode} /></section></div></main>;
}
