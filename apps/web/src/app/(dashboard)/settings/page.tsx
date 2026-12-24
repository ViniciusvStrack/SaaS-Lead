import { cookies } from "next/headers";
import { readProfile,type Insights } from "../../../lib/service-profile";
import { ProfileReport } from "../../profile-report";
import Link from "next/link";
import "../../(onboarding)/onboarding/onboarding.css";
import SettingsForm from "./settings-form";

export default async function SettingsPage() {
  const token=(await cookies()).get("saas_lead_session")?.value;
  const report=await readProfile<Insights>(token,"service-insights");
  return <main className="setup-page"><section className="setup-content" style={{ maxWidth: 900, margin: "auto", background: "white", borderRadius: 28 }}><header><Link href="/">← Voltar ao site</Link><h1>Configurações da empresa</h1><p>Controle o contexto que orienta análises, sugestões e regras comerciais.</p><Link href="/billing">Ver plano e uso →</Link><br /><Link href="/settings/whatsapp">Conectar WhatsApp →</Link></header><ProfileReport data={report}/><SettingsForm initial={null} /></section></main>;
}
