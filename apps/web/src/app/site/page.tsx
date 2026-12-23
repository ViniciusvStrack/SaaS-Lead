import { founders, jarvis, pilot } from "../offer";
import Link from "next/link";
import type { Metadata } from "next";
import "./site.css";
import { COMMERCIAL_PLANS } from "@saas-lead/contracts";
import { VitracyMark } from "./vitracy-mark";

export const metadata: Metadata = {
  title: "Vitracy | O contexto certo para vender melhor",
  description:
    "Transforme conversas do WhatsApp em prioridades claras, follow-ups e oportunidades para seu time comercial.",
  openGraph: {
    title: "Vitracy | O contexto certo para vender melhor",
    description:
      "Organize suas conversas, encontre oportunidades e aja no momento certo.",
    type: "website",
    locale: "pt_BR",
  },
  twitter: {
    card: "summary",
    title: "Vitracy | Inteligência comercial operacional",
    description:
      "Menos conversa perdida. Mais negócio fechado para seu time comercial.",
  },
};

const benefits = [
  { number: "01", title: "Prioridade sem achismo", text: "A Vitracy transforma cada conversa em contexto: o que está quente, o que esfriou e qual é o próximo melhor passo." },
  { number: "02", title: "Memória de cada cliente", text: "Histórico, objeções e oportunidades reunidos para sua equipe responder com consistência e velocidade." },
  { number: "03", title: "Ação que vira receita", text: "Sugestões práticas para o time agir agora — sem mais planilhas esquecidas ou follow-ups perdidos." },
];

const plans = COMMERCIAL_PLANS.map((plan) => ({ ...plan, price: `R$ ${plan.priceBrl.toLocaleString("pt-BR")}`, detail: plan.description, featured: plan.code === "professional_v2" }));

const faqs = [
  ["Preciso trocar meu WhatsApp?", "Não. A Vitracy se conecta ao fluxo que sua equipe já usa e organiza a inteligência por trás das conversas."],
  ["Em quanto tempo começo a ver valor?", "Depois do onboarding, você já encontra as prioridades e oportunidades mais importantes no primeiro painel."],
  ["Posso cancelar quando quiser?", "Confira a situação da assinatura e as condições de cancelamento no Mercado Pago antes de contratar."],
];

export default function SitePage() {
  const email = process.env.VITRACY_CONTACT_EMAIL?.trim();
  const contact = email && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email) ? `mailto:${email}` : null;
  return (
    <main className="site-page">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo principal</a>
      <nav className="site-nav" aria-label="Navegação principal">
        <Link className="brand" href="/" aria-label="Vitracy, início"><VitracyMark /><span>Vitracy</span></Link>
        <div className="nav-links"><a href="#como-funciona">Como funciona</a><a href="/planos">Planos</a><Link href="/ajuda">Dúvidas</Link></div>
        <div className="nav-actions"><Link className="login-link" href="/login">Entrar</Link><Link className="button button-small" href="/login?next=%2Fonboarding">Começar agora <span aria-hidden="true">↗</span></Link></div>
      </nav>

      <div id="conteudo"><section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span className="pulse" aria-hidden="true" /> Inteligência comercial que trabalha junto</p>
          <h1 id="hero-title">Toda conversa deixa um <em>sinal.</em></h1>
          <p className="hero-lede">A Vitracy identifica quem espera uma resposta no WhatsApp, recupera o contexto da conversa e sugere como retomar a negociação.</p>
        <div className="hero-actions"><Link className="button button-primary" href="/demo" aria-label="Explorar demonstração">Explorar demonstração <span aria-hidden="true">↗</span></Link><Link className="text-link" href="/planos">Comparar planos <span aria-hidden="true">→</span></Link></div>
          <p className="fine-print">Explore a demonstração sem cadastro. Os dados são fictícios.</p>
        </div>
        <div className="hero-visual" role="img" aria-label="Prévia ilustrativa do painel Vitracy com oportunidades prioritárias">
          <div className="visual-top"><span className="window-dots"><i /><i /><i /></span><span>VISÃO GERAL <b>EXEMPLO</b></span></div>
          <div className="visual-heading"><div><small>Bom dia, time.</small><h2>Onde agir agora</h2></div><span className="date">Hoje, 24 nov</span></div>
          <div className="signal-card"><div className="signal-icon">↗</div><div><small>SINAL DETECTADO</small><strong>8 oportunidades prontas para avançar</strong><p>+32% de intenção detectada esta semana</p></div><span className="card-arrow">→</span></div>
          <div className="mini-grid"><div><small>CONVERSAS ANALISADAS</small><strong>1.284</strong><span className="positive">+18,4%</span></div><div><small>EM RISCO</small><strong>12</strong><span className="risk">requer atenção</span></div></div>
          <div className="activity-line"><span className="avatar">MC</span><span>Marina sinalizou uma nova oportunidade</span><time>agora</time></div>
        </div>
      </section>

      <section className="proof-strip" aria-label="Fluxo comercial"><span>Da primeira mensagem ao retorno</span><div><b>01</b><small>Identifique a prioridade</small></div><div><b>02</b><small>Revise a sugestão</small></div><div><b>03</b><small>Combine o retorno</small></div></section>

      <section className="section benefits" id="como-funciona"><div className="section-intro"><p className="eyebrow">O seu novo braço comercial</p><h2>Clareza para decidir.<br /><em>Velocidade para agir.</em></h2><p>Seu time já tem as conversas. Nós entregamos o contexto, a prioridade e o próximo passo.</p></div><div className="benefit-list">{benefits.map((benefit) => <article className="benefit" key={benefit.number}><span>{benefit.number}</span><div><h3>{benefit.title}</h3><p>{benefit.text}</p></div><span className="benefit-arrow" aria-hidden="true">↗</span></article>)}</div></section>

      <section className="workflow section"><div className="section-label"><span>01 — FLUXO SIMPLES</span><span>DO DADO À DECISÃO</span></div><div className="workflow-grid"><div><h2>Seu time no controle, <em>sem trabalho extra.</em></h2><p>A Vitracy acompanha a operação nos bastidores e destaca o que merece atenção. Você mantém o foco no cliente.</p><Link className="text-link" href="/demo">Ver como funciona <span aria-hidden="true">→</span></Link></div><div className="steps"><div className="step"><b>01</b><div><h3>Conecte suas conversas</h3><p>Confira o número e autorize a conexão do canal.</p></div></div><div className="step"><b>02</b><div><h3>Deixe a Vitracy analisar</h3><p>O contexto aparece organizado, sem leitura manual.</p></div></div><div className="step"><b>03</b><div><h3>Aja com confiança</h3><p>Receba a prioridade e avance cada oportunidade.</p></div></div></div></div></section>

      <section className="pricing section" id="planos" aria-labelledby="pricing-title"><div className="center-intro"><p className="eyebrow">Planos que acompanham seu ritmo</p><h2 id="pricing-title">Comece pequeno.<br /><em>Amplie quando precisar.</em></h2><p>Escolha o plano para o momento da sua operação. Cada conversa analisada conta uma vez por mês (UTC).</p>
        <p>{pilot}</p><p>{founders}</p>
        {contact ? <a className="text-link" href={contact}>Solicitar convite por e-mail →</a> : <Link className="text-link" href="/demo">Explorar demonstração →</Link>}
      </div><div className="plans">{plans.map((plan) => <article className={`plan ${plan.featured ? "featured" : ""}`} key={plan.code}>{plan.featured && <span className="popular">PARA EQUIPES</span>}<h3>{plan.displayName}</h3><p>{plan.detail}</p><div className="price">{plan.price}<small>/mês</small></div><Link className={`button ${plan.featured ? "button-primary" : "button-outline"}`} href={`/onboarding?plan=${plan.code}`} aria-label={`Escolher o plano ${plan.displayName}`}>Escolher plano <span aria-hidden="true">↗</span></Link><ul>{plan.features.map((feature) => <li key={feature}><span aria-hidden="true">✓</span>{feature}</li>)}</ul></article>)}</div>
      <div className="center-intro"><p>{jarvis}</p></div></section>

      <section className="faq section" id="faq"><div className="faq-title"><p className="eyebrow">Perguntas frequentes</p><h2>Ficou alguma dúvida?</h2>{contact && <p>Se não encontrou o que procura, fale com nosso time.</p>}{contact && <a className="text-link" href={contact}>Falar com a gente <span aria-hidden="true">→</span></a>}</div><div className="faq-list">{faqs.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>

      <section className="final-cta"><div><p className="eyebrow">O próximo cliente está na sua operação</p><h2>Comece a enxergar<br /><em>as oportunidades.</em></h2></div><Link className="button button-light" href="/demo">Explorar demonstração <span aria-hidden="true">↗</span></Link></section>
      <footer className="site-footer"><Link className="brand" href="/"><VitracyMark /><span>Vitracy</span></Link><p>Sinais claros para decisões comerciais melhores.</p><div><a href="#como-funciona">Produto</a><a href="#planos">Planos</a><Link href="/ajuda">Ajuda</Link><Link href="/privacy">Privacidade</Link><Link href="/terms">Termos</Link>{contact && <a href={contact}>Contato</a>}</div><small>© 2026 Vitracy. Feito para vender melhor.</small></footer></div>
    </main>
  );
}
