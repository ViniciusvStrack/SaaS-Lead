import Link from "next/link";
import type { Metadata } from "next";
import "./site.css";
import { SinaloMark } from "./sinalo-mark.js";

export const metadata: Metadata = {
  title: "Sinalo | O contexto certo para vender melhor",
  description:
    "Transforme conversas do WhatsApp em prioridades claras, follow-ups e oportunidades para seu time comercial.",
  openGraph: {
    title: "Sinalo | O contexto certo para vender melhor",
    description:
      "Organize suas conversas, encontre oportunidades e aja no momento certo.",
    type: "website",
    locale: "pt_BR",
  },
  twitter: {
    card: "summary",
    title: "Sinalo | Inteligência comercial operacional",
    description:
      "Menos conversa perdida. Mais negócio fechado para seu time comercial.",
  },
};

const benefits = [
  { number: "01", title: "Prioridade sem achismo", text: "O Lead transforma cada conversa em contexto: o que está quente, o que esfriou e qual é o próximo melhor passo." },
  { number: "02", title: "Memória de cada cliente", text: "Histórico, objeções e oportunidades reunidos para sua equipe responder com consistência e velocidade." },
  { number: "03", title: "Ação que vira receita", text: "Sugestões práticas para o time agir agora — sem mais planilhas esquecidas ou follow-ups perdidos." },
];

const plans = [
  { code: "essential", name: "Essencial", price: "R$ 199", detail: "para começar com clareza", features: ["1.000 conversas/mês", "1 conexão WhatsApp", "Assistente de leads", "Suporte por e-mail"] },
  { code: "professional", name: "Crescimento", price: "R$ 399", detail: "para times em movimento", featured: true, features: ["5.000 conversas/mês", "3 conexões WhatsApp", "Insights e prioridades", "Suporte prioritário"] },
  { code: "performance", name: "Escala", price: "R$ 799", detail: "para operações comerciais", features: ["20.000 conversas/mês", "Conexões ilimitadas", "Relatórios executivos", "Atendimento dedicado"] },
];

const faqs = [
  ["Preciso trocar meu WhatsApp?", "Não. O Sinalo se conecta ao fluxo que sua equipe já usa e organiza a inteligência por trás das conversas."],
  ["Em quanto tempo começo a ver valor?", "Depois do onboarding, você já encontra as prioridades e oportunidades mais importantes no primeiro painel."],
  ["Posso cancelar quando quiser?", "Sim. Os planos são mensais e você pode cancelar sem multa diretamente pela área de cobrança."],
];

export default function SitePage() {
  return (
    <main className="site-page">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo principal</a>
      <nav className="site-nav" aria-label="Navegação principal">
        <Link className="brand" href="/site" aria-label="Sinalo, início"><SinaloMark /><span>Sinalo</span></Link>
        <div className="nav-links"><a href="#como-funciona">Como funciona</a><a href="#planos">Planos</a><a href="#faq">FAQ</a></div>
        <div className="nav-actions"><Link className="login-link" href="/login">Entrar</Link><Link className="button button-small" href="/login?next=%2Fonboarding">Começar agora <span aria-hidden="true">↗</span></Link></div>
      </nav>

      <div id="conteudo"><section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span className="pulse" aria-hidden="true" /> Inteligência comercial que trabalha junto</p>
          <h1 id="hero-title">Toda conversa deixa um <em>sinal.</em></h1>
          <p className="hero-lede">O Sinalo transforma conversas comerciais em prioridades claras, próximos passos e oportunidades que seu time consegue agir antes que esfriem.</p>
        <div className="hero-actions"><Link className="button button-primary" href="/login?next=%2Fonboarding" aria-label="Começar gratuitamente no Sinalo">Começar gratuitamente <span aria-hidden="true">↗</span></Link><Link className="text-link" href="/login">Já tenho uma conta <span aria-hidden="true">→</span></Link></div>
          <p className="fine-print">Sem cartão de crédito · primeiros sinais em poucos minutos</p>
        </div>
        <div className="hero-visual" role="img" aria-label="Prévia ilustrativa do painel Sinalo com oportunidades prioritárias">
          <div className="visual-top"><span className="window-dots"><i /><i /><i /></span><span>VISÃO GERAL <b>● AO VIVO</b></span></div>
          <div className="visual-heading"><div><small>Bom dia, time.</small><h2>Onde agir agora</h2></div><span className="date">Hoje, 24 nov</span></div>
          <div className="signal-card"><div className="signal-icon">↗</div><div><small>SINAL DETECTADO</small><strong>8 oportunidades prontas para avançar</strong><p>+32% de intenção detectada esta semana</p></div><span className="card-arrow">→</span></div>
          <div className="mini-grid"><div><small>CONVERSAS ANALISADAS</small><strong>1.284</strong><span className="positive">+18,4%</span></div><div><small>EM RISCO</small><strong>12</strong><span className="risk">requer atenção</span></div></div>
          <div className="activity-line"><span className="avatar">MC</span><span>Marina sinalizou uma nova oportunidade</span><time>agora</time></div>
        </div>
      </section>

      <section className="proof-strip" aria-label="Resultados do produto"><span>Construído para equipes que querem vender melhor</span><div><b>+32%</b><small>intenção identificada</small></div><div><b>3,4h</b><small>economizadas por dia</small></div><div><b>24/7</b><small>assistente disponível</small></div></section>

      <section className="section benefits" id="como-funciona"><div className="section-intro"><p className="eyebrow">O seu novo braço comercial</p><h2>Clareza para decidir.<br /><em>Velocidade para agir.</em></h2><p>Seu time já tem as conversas. Nós entregamos o contexto, a prioridade e o próximo passo.</p></div><div className="benefit-list">{benefits.map((benefit) => <article className="benefit" key={benefit.number}><span>{benefit.number}</span><div><h3>{benefit.title}</h3><p>{benefit.text}</p></div><span className="benefit-arrow" aria-hidden="true">↗</span></article>)}</div></section>

      <section className="workflow section"><div className="section-label"><span>01 — FLUXO SIMPLES</span><span>DO DADO À DECISÃO</span></div><div className="workflow-grid"><div><h2>Seu time no controle, <em>sem trabalho extra.</em></h2><p>O SaaS Lead acompanha a operação nos bastidores e destaca o que merece atenção. Você mantém o foco no cliente.</p><Link className="text-link" href="/onboarding">Ver como funciona <span aria-hidden="true">→</span></Link></div><div className="steps"><div className="step"><b>01</b><div><h3>Conecte suas conversas</h3><p>Integre seu canal em poucos minutos, com segurança.</p></div></div><div className="step"><b>02</b><div><h3>Deixe o Lead analisar</h3><p>O contexto aparece organizado, sem leitura manual.</p></div></div><div className="step"><b>03</b><div><h3>Aja com confiança</h3><p>Receba a prioridade e avance cada oportunidade.</p></div></div></div></div></section>

      <section className="pricing section" id="planos" aria-labelledby="pricing-title"><div className="center-intro"><p className="eyebrow">Planos que acompanham seu ritmo</p><h2 id="pricing-title">Comece pequeno.<br /><em>Cresça sem limites.</em></h2><p>Escolha o plano para o momento da sua operação. Você pode mudar quando quiser.</p></div><div className="plans">{plans.map((plan) => <article className={`plan ${plan.featured ? "featured" : ""}`} key={plan.code}>{plan.featured && <span className="popular">MAIS ESCOLHIDO</span>}<h3>{plan.name}</h3><p>{plan.detail}</p><div className="price">{plan.price}<small>/mês</small></div><Link className={`button ${plan.featured ? "button-primary" : "button-outline"}`} href={`/onboarding?plan=${plan.code}`} aria-label={`Escolher o plano ${plan.name}`}>Escolher plano <span aria-hidden="true">↗</span></Link><ul>{plan.features.map((feature) => <li key={feature}><span aria-hidden="true">✓</span>{feature}</li>)}</ul></article>)}</div></section>

      <section className="faq section" id="faq"><div className="faq-title"><p className="eyebrow">Perguntas frequentes</p><h2>Ficou alguma dúvida?</h2><p>Se não encontrou o que procura, fale com nosso time.</p><a className="text-link" href="mailto:oi@saaslead.com.br">Falar com a gente <span aria-hidden="true">→</span></a></div><div className="faq-list">{faqs.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>

      <section className="final-cta"><div><p className="eyebrow">O próximo cliente está na sua operação</p><h2>Comece a enxergar<br /><em>as oportunidades.</em></h2></div><Link className="button button-light" href="/login?next=%2Fonboarding">Começar gratuitamente <span aria-hidden="true">↗</span></Link></section>
      <footer className="site-footer"><Link className="brand" href="/site"><SinaloMark /><span>Sinalo</span></Link><p>Sinais claros para decisões comerciais melhores.</p><div><a href="#como-funciona">Produto</a><a href="#planos">Planos</a><a href="mailto:oi@sinalo.com.br">Contato</a></div><small>© 2026 Sinalo. Feito para vender melhor.</small></footer></div>
    </main>
  );
}
