"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="simple-page" role="alert">
    <p className="eyebrow">PIPELINE COMERCIAL</p>
    <h1>Não foi possível carregar o pipeline</h1>
    <p className="subtitle">Os dados não foram alterados. Tente novamente ou volte mais tarde.</p>
    <button type="button" onClick={reset}>Tentar novamente</button>
  </main>;
}
