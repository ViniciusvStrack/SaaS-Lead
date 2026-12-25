import Link from "next/link";
import { cookies } from "next/headers";
import { loadOpportunities } from "../../../lib/opportunities";
import { Results } from "./results";
import "./activity.css";

export default async function ActivityPage() {
  const token = (await cookies()).get("saas_lead_session")?.value;
  const result = await loadOpportunities(token, process.env.API_BASE_URL);
  const email = process.env.VITRACY_CONTACT_EMAIL?.trim();
  const contact = email && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email) ? "mailto:"+email : null;
  return <main className="activity-page">
    <nav><Link href="/opportunities">← Oportunidades</Link><Link href="/privacy">Privacidade</Link></nav>
    <header><p className="activity-eyebrow">DESEMPENHO COMERCIAL</p>
      <h1>Resultados e atividade</h1>
      <p>Confira os resultados registrados pela equipe e retome as negociações em aberto.</p>
    </header>
    <Results result={result}/>
    <aside className="privacy-panel"><h2>Direitos do titular</h2>
      <p>Para exportar dados ou solicitar exclusão, procure o administrador da sua organização. Evite enviar documentos pessoais por e-mail.</p>
      {contact && <p><a href={contact}>Contatar a Vitracy</a></p>}
      <Link href="/privacy">Consultar a política de privacidade</Link>
    </aside>
  </main>;
}
