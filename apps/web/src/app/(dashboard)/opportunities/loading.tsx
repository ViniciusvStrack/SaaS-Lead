export default function Loading() {
  return <main className="simple-page" aria-busy="true" aria-live="polite">
    <p className="eyebrow">PIPELINE COMERCIAL</p>
    <h1>Carregando oportunidades</h1>
    <p className="subtitle">Estamos preparando os sinais comerciais da sua empresa.</p>
    <div role="status" className="demo-notice compact">Carregando métricas e oportunidades…</div>
  </main>;
}
