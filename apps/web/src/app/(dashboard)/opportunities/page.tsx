import { Queue } from "./queue";
import Link from "next/link";
import { cookies } from "next/headers";
import { loadOpportunities, type OpportunitiesResult } from "../../../lib/opportunities";

export const dynamic = "force-dynamic";

export default async function OpportunitiesPage() {
  const token = (await cookies()).get("saas_lead_session")?.value;
  const result = await loadOpportunities(token, process.env.API_BASE_URL);
  return <OpportunitiesView result={result} />;
}

export function OpportunitiesView({ result }: { result: OpportunitiesResult }) {
  return <main className="simple-page">
    <Link className="back" href="/">← Voltar ao site</Link>
    <p className="eyebrow">ROTINA COMERCIAL</p><h1>Oportunidades</h1>
    <p className="subtitle">Priorize retornos, revise a conversa e registre o resultado.</p>
    {result.status === "unauthenticated" && <Link href="/login">Entrar com acesso por e-mail</Link>}
    {result.status === "unavailable" && <p role="alert">Não foi possível carregar as oportunidades. <Link href="/opportunities">Tentar novamente</Link></p>}
    {result.status === "ready" && <Queue items={result.items}/>}
  </main>;
}
