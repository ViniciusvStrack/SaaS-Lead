import Link from "next/link";
import type { Insights } from "../lib/service-profile";
import "./profile-report.css";

export function ProfileReport({data}:{data:Insights|null}){
  const top=data?.topics[0];
  const tips:Record<string,string>={
    "Preço e orçamento":"Ao enviar uma proposta, explique o que está incluído e combine uma data para o retorno.",
    Agendamento:"Confirme dois horários disponíveis com a equipe antes de oferecê-los.",
    Disponibilidade:"Confira o estoque ou a agenda antes de prometer disponibilidade.",
    Entrega:"Confirme o destino e consulte o prazo antes de responder.",
    Pagamento:"Deixe as condições aprovadas pela empresa à mão antes de negociar.",
    Suporte:"Separe pedidos de suporte das oportunidades de venda e encaminhe ao responsável."
  };
  return <section className="service-report" aria-label="Diagnóstico do atendimento">
    <h2>Como sua equipe atende</h2>
    {!data?<p>Diagnóstico indisponível. Confira sua sessão e tente novamente.</p>:!data.sample?
      <p>Ainda não há conversas abertas com mensagens recentes. <Link href="/settings/whatsapp">Confira a conexão do WhatsApp</Link>.</p>:
      <>
        <p>{data.sample} conversas abertas com atividade nos últimos 30 dias. Até 100 conversas e 50 mensagens recentes por conversa.</p>
        <div className="service-numbers">
          <div><strong>{data.pending}</strong>com última mensagem do cliente</div>
          <div><strong>{data.medianMinutes===null?"Sem dados":data.medianMinutes.toLocaleString("pt-BR",{maximumFractionDigits:1})+" min"}</strong>mediana até a primeira resposta observada em {data.answered} conversas, fora do expediente inclusive</div>
          <div><strong>{data.outboundCount}</strong>mensagens enviadas pela equipe ou automações</div>
        </div>
        {data.averageLength!==null && <p>Nos textos enviados, {data.greetingPercent}% começam com saudação e {data.questionPercent}% incluem uma pergunta. Média de {data.averageLength} caracteres.</p>}
        {top && <><h3>Assuntos que os clientes mencionam</h3>
          {data.topics.map(t=><div key={t.label} className="topic"><span>{t.label}</span><progress aria-label={t.label} max={data.sample} value={t.count}/><b>{t.count}</b></div>)}
          <small>Contagem por palavras-chave. Uma conversa pode aparecer em mais de um assunto.</small>
          <p><strong>Experimente na próxima conversa</strong> — {tips[top.label]??"Confirme a necessidade do cliente."}</p></>}
        {data.pending>0 && <Link href="/opportunities">Revisar oportunidades e agendar retornos →</Link>}
        <p><small>O histórico não altera as regras da empresa. Confira possíveis lacunas na sincronização de respostas antes de avaliar a equipe.</small></p>
      </>}
  </section>;
}
