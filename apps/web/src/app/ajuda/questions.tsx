"use client";
import { founders, jarvis, pilot } from "../offer";
import Link from "next/link";
import { useState } from "react";

const topics = [
  ["Início", "Como funciona o piloto assistido?", pilot, "/demo", "Explorar demonstração"],
  ["Início", "Quais são as condições para empresas fundadoras?", founders, "/planos", "Ver planos"],
  ["Voz", "Posso contratar o Jarvis?", jarvis, "/planos", "Ver planos"],
  ["Acesso", "Não recebi o link de login. E agora?", "Confira o endereço profissional e a pasta de spam. Se o link expirou, peça outro e use a mensagem mais recente. Nunca compartilhe o link.", "/login", "Pedir novo link"],
  ["Início", "Como configurar minha empresa?", "Preencha os dados da operação e revise as informações usadas nas sugestões comerciais.", "/onboarding", "Abrir configuração"],
  ["WhatsApp", "Onde conecto meu número?", "Abra as configurações de WhatsApp com uma conta autorizada. Confira o número e o estado da conexão.", "/settings/whatsapp", "Ver conexões"],
  ["Vendas", "Como retomar uma proposta?", "Abra a oportunidade, confira a última mensagem e revise a sugestão antes de aprovar o envio.", "/opportunities", "Ver oportunidades"],
  ["Equipe", "Como convidar um vendedor?", "Use o e-mail profissional do vendedor. Confira as permissões antes de enviar o convite.", "/settings/team", "Gerenciar equipe"],
  ["Cobrança", "Qual plano atende meu time?", "Compare usuários, números de WhatsApp e volume mensal de conversas.", "/planos", "Comparar planos"],
  ["Cobrança", "Como conferir o pagamento?", "Se a confirmação estiver pendente, confira o pagamento no Mercado Pago antes de tentar de novo.", "/billing", "Ver assinatura"],
  ["Privacidade", "Quais dados a Vitracy utiliza?", "Consulte as categorias de dados e os direitos de acesso, correção e exclusão na política de privacidade.", "/privacy", "Ler a política"],
] as const;

const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function matchingTopics(query: string) {
  const terms = normalize(query.trim()).split(/\s+/);
  return topics.filter(row => terms.every(term => normalize(row.slice(0, 3).join(" ")).includes(term)));
}

export default function Questions() {
  const [query, setQuery] = useState("");
  const results = matchingTopics(query);
  return <section className="vt-questions">
    <label htmlFor="help-query">Buscar por assunto</label>
    <input id="help-query" type="search" placeholder="Ex. cobrança, login ou WhatsApp"
      value={query} onChange={event => setQuery(event.target.value)} />
    <p role="status">{results.length ? `Resultados encontrados: ${results.length}` : "Nenhuma resposta encontrada. Tente outra palavra."}</p>
    {query && <button type="button" onClick={() => setQuery("")}>Limpar busca</button>}
    {results.map(([topic, title, answer, href, action]) =>
      <details key={title}><summary><small>{topic}</small>{title}</summary>
        <p>{answer}</p><Link href={href}>{action} →</Link></details>)}
  </section>;
}
