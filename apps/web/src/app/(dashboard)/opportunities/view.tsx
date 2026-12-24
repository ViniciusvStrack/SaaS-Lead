import { Agenda } from "./agenda";
import type { ReturnsData } from "../../../lib/returns";
import { Queue } from "./queue";
import Link from "next/link";
import type { OpportunitiesResult } from "../../../lib/opportunities";

export function OpportunitiesView({ result,agenda }: { result: OpportunitiesResult; agenda?:ReturnsData|null }) {
  return <main className="simple-page">
    <Link className="back" href="/">← Voltar ao site</Link>
    <p className="eyebrow">ROTINA COMERCIAL</p><h1>Oportunidades</h1>
    <p className="subtitle">Priorize retornos, revise a conversa e registre o resultado.</p>
    {result.status === "unauthenticated" && <Link href="/login">Entrar com acesso por e-mail</Link>}
    {result.status === "unavailable" && <p role="alert">Não foi possível carregar as oportunidades. <Link href="/opportunities">Tentar novamente</Link></p>}
    {result.status === "ready" && (agenda ? <Agenda data={agenda}/> : <p role="alert">Agenda indisponível. Atualize a página para conferir seus retornos.</p>)}
    {result.status === "ready" && <Queue items={result.items}/>}
  </main>;
}
